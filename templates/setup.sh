#!/bin/bash
# Finishes setting up MyProject: checks the tools, restores, builds, creates the
# initial database migration, runs the tests and commits the result. The project
# is already renamed and configured. Run ./setup.sh --help for the options and
# exit codes. A successful run deletes this script and setup.ps1.

# bash only: dash, zsh and others stop here with a clear message.
if [ -z "${BASH_VERSION:-}" ]; then
    echo 'setup.sh needs bash: run ./setup.sh or bash setup.sh' >&2
    exit 2
fi
set +o posix
set -Eeuo pipefail

NAME='MyProject'
MIN_NODE_MAJOR=24

YES=0
NO_MIGRATION=0
NO_BUILD=0
NO_COMMIT=0

REPO_STATE=''
USE_GIT=1
CREATED_REPO=0
LOG=''
STEP_COUNT=0
STEP_K=0
STEP_TITLE=''
STEP_START=0
START=$SECONDS
ERRORS=0
LAST_COMMAND=''
CMD_LINE=0

# ===========================================================================
# Output
# ===========================================================================

C_GREEN=''
C_RED=''
C_YELLOW=''
C_DIM=''
C_BOLD=''
C_RESET=''
FANCY=0
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ] && [ -z "${CI:-}" ] && [ "${TERM:-}" != dumb ]; then
    FANCY=1
    C_GREEN=$'\033[32m'
    C_RED=$'\033[31m'
    C_YELLOW=$'\033[33m'
    C_DIM=$'\033[2m'
    C_BOLD=$'\033[1m'
    C_RESET=$'\033[0m'
fi

out() { printf '%s\n' "$1"; }
heading() { printf '%s%s%s\n' "$C_BOLD" "$1" "$C_RESET"; }
ok() { printf '  %s+%s %s\n' "$C_GREEN" "$C_RESET" "$1"; }
warn() { printf '  %s!%s %s\n' "$C_YELLOW" "$C_RESET" "$1"; }
bad() {
    printf '  %sx%s %s\n' "$C_RED" "$C_RESET" "$1"
    ERRORS=$((ERRORS + 1))
}
hint() { printf '      %s%s%s\n' "$C_DIM" "$1" "$C_RESET"; }

duration() {
    local s=$1
    if [ "$s" -lt 60 ]; then
        DUR="${s}s"
    else
        DUR="$((s / 60))m $((s % 60))s"
    fi
}

print_help() {
    printf '%s\n' \
        'Usage: ./setup.sh [options]' \
        '' \
        "Finishes setting up $NAME: checks the tools, restores, builds (Release)," \
        'creates the initial database migration, runs the tests, removes setup.sh' \
        'and setup.ps1 and commits the result. Creates a git repository with a' \
        'baseline commit first when there is none.' \
        '' \
        'Options:' \
        '      --no-migration    Do not create the initial database migration' \
        '      --no-build        Do not run the tests (the build still runs for the migration)' \
        '      --no-commit       Leave the changes uncommitted' \
        '  -y, --yes             No prompts' \
        '  -h, --help            Show this help' \
        '' \
        'Environment:' \
        '  NO_COLOR, CI          Plain output: no colors' \
        '' \
        'Exit codes:' \
        '  0 success, 1 internal error, 2 usage error, 3 prerequisites missing,' \
        '  4 aborted, 5 file changes failed, 6 restore failed, 7 build failed,' \
        '  8 migration failed, 9 tests failed, 11 git failed, 130 interrupted'
}

# ===========================================================================
# Arguments
# ===========================================================================

parse_args() {
    local arg
    for arg in "$@"; do
        case $arg in
            -h | --help)
                print_help
                exit 0
                ;;
            -y | --yes) YES=1 ;;
            --no-migration) NO_MIGRATION=1 ;;
            --no-build) NO_BUILD=1 ;;
            --no-commit) NO_COMMIT=1 ;;
            *)
                out "Unknown option: $arg"
                out 'Run ./setup.sh --help for usage.'
                exit 2
                ;;
        esac
    done
}

build_runs() {
    [ "$NO_BUILD" = 0 ] || [ "$NO_MIGRATION" = 0 ]
}

# ===========================================================================
# Prerequisites
# ===========================================================================

# Returns 0 when version a.b.c >= x.y.z: version_ge a b c x y z
version_ge() {
    if [ "$1" -ne "$4" ]; then
        [ "$1" -gt "$4" ]
        return
    fi
    if [ "$2" -ne "$5" ]; then
        [ "$2" -gt "$5" ]
        return
    fi
    [ "$3" -ge "$6" ]
}

check_git() {
    local top prefix uname uemail
    if ! command -v git >/dev/null 2>&1; then
        bad 'git not found'
        hint 'Install: https://git-scm.com/downloads'
        USE_GIT=0
        return 0
    fi
    ok "git $(git --version 2>/dev/null | sed 's/^git version //')"

    top=$(git rev-parse --show-toplevel 2>/dev/null || true)
    if [ -z "$top" ] && { [ -e .git ] || [ -L .git ]; }; then
        bad 'Git cannot read the repository in this folder'
        hint "Check it with: git status"
        return 0
    fi
    if [ -z "$top" ]; then
        REPO_STATE='none'
        warn 'Not a git repository: setup will create one with a baseline commit first'
    else
        prefix=$(git rev-parse --show-prefix 2>/dev/null || echo '?')
        if [ -n "$prefix" ]; then
            REPO_STATE='nested'
            if [ "$NO_COMMIT" = 1 ]; then
                warn "This folder is inside another git repository ($top): git steps skipped"
                USE_GIT=0
                return 0
            fi
            bad "This folder is inside another git repository ($top)"
            hint 'Move the project to its own folder, or pass --no-commit to skip all git steps.'
            return 0
        fi
        if git rev-parse --verify -q HEAD >/dev/null 2>&1; then
            REPO_STATE='ok'
            ok "Git repository (HEAD $(git rev-parse --short HEAD 2>/dev/null))"
        else
            REPO_STATE='empty'
            warn 'Repository has no commits: setup will create a baseline commit first'
        fi
    fi

    if [ "$REPO_STATE" != ok ] || [ "$NO_COMMIT" = 0 ]; then
        uname=$(git config --get user.name 2>/dev/null || true)
        uemail=$(git config --get user.email 2>/dev/null || true)
        if [ -n "$uname" ] && [ -n "$uemail" ]; then
            ok "Git identity $uname <$uemail>"
        else
            bad 'Git user.name or user.email is not set'
            hint 'Fix: git config --global user.name "Your Name"'
            hint '     git config --global user.email you@example.com'
        fi
    fi
}

check_dotnet() {
    local gj re pmaj pmin ppat pinned sdks line v dv installed='' best=''
    local vre='^([0-9]+)\.([0-9]+)\.([0-9]+)(.*)$'
    gj=$(cat global.json 2>/dev/null || true)
    re='"version"[[:space:]]*:[[:space:]]*"([0-9]+)\.([0-9]+)\.([0-9]+)"'
    if ! [[ $gj =~ $re ]]; then
        bad '.NET SDK version not found in global.json (sdk.version)'
        return 0
    fi
    pmaj=${BASH_REMATCH[1]}
    pmin=${BASH_REMATCH[2]}
    ppat=${BASH_REMATCH[3]}
    pinned="$pmaj.$pmin.$ppat"
    if command -v dotnet >/dev/null 2>&1; then
        sdks=$(DOTNET_NOLOGO=1 dotnet --list-sdks </dev/null 2>/dev/null || true)
        while IFS= read -r line; do
            v=${line%% *}
            [[ $v =~ $vre ]] || continue
            installed="${installed:+$installed, }$v"
            [ "${BASH_REMATCH[1]}" = "$pmaj" ] || continue
            version_ge "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}" "$pmaj" "$pmin" "$ppat" || continue
            # A prerelease of the pinned version sorts below it, so dotnet will not pick it
            if [ -n "${BASH_REMATCH[4]}" ] && [ "${BASH_REMATCH[2]}.${BASH_REMATCH[3]}" = "$pmin.$ppat" ]; then
                continue
            fi
            best=$v
        done <<<"$sdks"
    fi
    if [ -z "$best" ]; then
        bad ".NET SDK $pmaj.x >= $pinned not found (installed: ${installed:-none})"
        hint "Install: https://dotnet.microsoft.com/download/dotnet/$pmaj.0"
        return 0
    fi
    ok ".NET SDK $best (global.json requires $pmaj.x >= $pinned)"
    dv=$(DOTNET_NOLOGO=1 dotnet --version </dev/null 2>/dev/null || true)
    if [ -n "$dv" ] && [ "${dv%%.*}" != "$pmaj" ]; then
        warn "dotnet will use SDK $dv here (global.json rollForward); the build targets $pmaj.x"
    fi
}

check_dotnet_ef() {
    if grep -q '"dotnet-ef"' .config/dotnet-tools.json 2>/dev/null; then
        ok 'dotnet-ef (local tool, restored during setup)'
    else
        bad '.config/dotnet-tools.json with dotnet-ef not found'
        hint 'Pass --no-migration to skip the migration.'
    fi
}

check_node() {
    local nv='' re='^v([0-9]+)\.'
    if command -v node >/dev/null 2>&1; then
        nv=$(node --version </dev/null 2>/dev/null || true)
    fi
    if [[ $nv =~ $re ]] && [ "${BASH_REMATCH[1]}" -ge "$MIN_NODE_MAJOR" ]; then
        ok "Node.js $nv"
    else
        bad "Node.js $MIN_NODE_MAJOR or later not found (found ${nv:-nothing})"
        hint 'Install: https://nodejs.org/'
    fi
}

check_pnpm() {
    local pj re pinned='' pmaj='' pv='' line found=''
    pj=$(cat src/frontend/package.json 2>/dev/null || true)
    re='"packageManager"[[:space:]]*:[[:space:]]*"pnpm@(([0-9]+)[^"+]*)'
    if [[ $pj =~ $re ]]; then
        pinned=${BASH_REMATCH[1]}
        pmaj=${BASH_REMATCH[2]}
    fi
    if command -v pnpm >/dev/null 2>&1; then
        pv=$(cd src/frontend && COREPACK_ENABLE_DOWNLOAD_PROMPT=0 pnpm --version </dev/null 2>/dev/null || true)
        while IFS= read -r line; do
            case $line in [0-9]*.*) found=$line ;; esac
        done <<<"$pv"
    fi
    if [ -n "$found" ] && { [ -z "$pmaj" ] || [ "${found%%.*}" = "$pmaj" ]; }; then
        ok "pnpm $found${pinned:+ (package.json pins pnpm@$pinned)}"
    else
        bad "pnpm ${pmaj:-?}.x not found (found ${found:-nothing})"
        hint 'Fix: corepack enable'
    fi
}

# Runs a probe with no stdin and its output discarded, killing it after $1 seconds
# so a hung daemon cannot stall setup.
probe_with_timeout() {
    local secs=$1 pid ticks=0
    shift
    "$@" </dev/null >/dev/null 2>&1 &
    pid=$!
    while kill -0 "$pid" 2>/dev/null; do
        if [ "$ticks" -ge $((secs * 5)) ]; then
            kill -TERM "$pid" 2>/dev/null
            sleep 1
            kill -KILL "$pid" 2>/dev/null
            wait "$pid" 2>/dev/null
            return 124
        fi
        sleep 0.2
        ticks=$((ticks + 1))
    done
    wait "$pid"
}

check_prerequisites() {
    heading 'Checking prerequisites'
    if [ ! -f "src/backend/$NAME.slnx" ]; then
        bad "src/backend/$NAME.slnx not found: run setup.sh from the generated project"
        return 0
    fi
    check_git
    if build_runs; then
        check_dotnet
    fi
    if [ "$NO_MIGRATION" = 0 ]; then
        check_dotnet_ef
    fi
    if [ -d src/frontend ]; then
        check_node
        check_pnpm
    fi
    if command -v docker >/dev/null 2>&1 && probe_with_timeout 10 docker info --format '{{.ServerVersion}}'; then
        ok 'Docker is running'
    else
        warn 'Docker is not running: you need it to run the app, not to set it up'
    fi
}

# ===========================================================================
# Plan
# ===========================================================================

STEPS=''

plan_steps() {
    STEPS=''
    if [ "$USE_GIT" = 1 ] && { [ "$REPO_STATE" = none ] || [ "$REPO_STATE" = empty ]; }; then
        STEPS="$STEPS baseline"
    fi
    [ "$NO_MIGRATION" = 0 ] && STEPS="$STEPS tools"
    if build_runs; then
        STEPS="$STEPS restore build"
    fi
    [ "$NO_MIGRATION" = 0 ] && STEPS="$STEPS migration"
    [ "$NO_BUILD" = 0 ] && STEPS="$STEPS tests"
    STEPS="$STEPS cleanup"
    if [ "$USE_GIT" = 1 ] && [ "$NO_COMMIT" = 0 ]; then
        STEPS="$STEPS commit"
    fi
    set -- $STEPS
    STEP_COUNT=$#
}

step_title() {
    case $1 in
        baseline) STEP_TITLE='Creating a git baseline commit' ;;
        tools) STEP_TITLE='Restoring .NET tools' ;;
        restore) STEP_TITLE='Restoring packages' ;;
        build)
            if [ "$NO_BUILD" = 1 ]; then
                STEP_TITLE='Building the solution (Release, needed for the migration)'
            else
                STEP_TITLE='Building the solution (Release)'
            fi
            ;;
        migration) STEP_TITLE='Creating the initial migration' ;;
        tests) STEP_TITLE='Running the tests' ;;
        cleanup) STEP_TITLE='Removing setup.sh and setup.ps1' ;;
        commit) STEP_TITLE='Committing' ;;
    esac
}

print_plan() {
    local s k=0
    out ''
    heading 'Plan'
    for s in $STEPS; do
        k=$((k + 1))
        step_title "$s"
        out "  $k. $STEP_TITLE"
    done
    [ "$NO_MIGRATION" = 1 ] && out "  ${C_DIM}skipped: initial migration (--no-migration)${C_RESET}"
    [ "$NO_BUILD" = 1 ] && out "  ${C_DIM}skipped: tests (--no-build)${C_RESET}"
    [ "$NO_COMMIT" = 1 ] && out "  ${C_DIM}skipped: commit (--no-commit)${C_RESET}"
    return 0
}

confirm_plan() {
    local ans
    [ "$YES" = 1 ] && return 0
    if [ ! -t 0 ]; then
        out ''
        out 'No interactive terminal. To run unattended, pass --yes: ./setup.sh --yes'
        exit 2
    fi
    out ''
    while :; do
        IFS= read -r -p 'Proceed? [Y/n] ' ans || {
            printf '\n'
            exit 4
        }
        case $ans in
            '' | y | Y | yes | YES | Yes) return 0 ;;
            n | N | no | NO | No)
                out 'Aborted. Nothing was changed.'
                exit 4
                ;;
        esac
        out '  Please answer y or n.'
    done
}

# ===========================================================================
# Steps
# ===========================================================================

step_begin() {
    STEP_K=$((STEP_K + 1))
    step_title "$1"
    STEP_START=$SECONDS
    printf '\n==> [%s/%s] %s\n' "$STEP_K" "$STEP_COUNT" "$STEP_TITLE" >>"$LOG"
    if [ "$FANCY" = 1 ]; then
        printf '  [%s/%s] %s...' "$STEP_K" "$STEP_COUNT" "$STEP_TITLE"
    else
        out "[$STEP_K/$STEP_COUNT] $STEP_TITLE..."
    fi
}

step_ok() {
    duration $((SECONDS - STEP_START))
    if [ "$FANCY" = 1 ]; then
        printf '\r\033[K  %s+%s [%s/%s] %s  %s\n' "$C_GREEN" "$C_RESET" "$STEP_K" "$STEP_COUNT" "$STEP_TITLE" "$DUR"
    else
        out "[$STEP_K/$STEP_COUNT] done in $DUR"
    fi
}

step_failed_line() {
    duration $((SECONDS - STEP_START))
    if [ "$FANCY" = 1 ]; then
        printf '\r\033[K  %sx%s [%s/%s] %s failed after %s\n' "$C_RED" "$C_RESET" "$STEP_K" "$STEP_COUNT" "$STEP_TITLE" "$DUR"
    else
        out "[$STEP_K/$STEP_COUNT] failed after $DUR"
    fi
}

# Runs a command with its output in the log. Returns its exit code.
# Joins arguments into a line that can be pasted back into a shell, single-quoting
# any argument that holds spaces or shell metacharacters.
quote_command() {
    local arg line='' q="'"
    for arg in "$@"; do
        if [[ -n $arg && $arg =~ ^[A-Za-z0-9_./:=@%+,-]+$ ]]; then
            line="$line $arg"
        else
            line="$line '${arg//$q/$q\\$q$q}'"
        fi
    done
    printf '%s' "${line# }"
}

run() {
    local rc=0
    LAST_COMMAND=$(quote_command "$@")
    CMD_LINE=$(wc -l <"$LOG" | tr -d ' ')
    printf '$ %s\n' "$LAST_COMMAND" >>"$LOG"
    (
        export DOTNET_NOLOGO=1 MSBUILDDISABLENODEREUSE=1 DOTNET_CLI_USE_MSBUILD_SERVER=0 GIT_TERMINAL_PROMPT=0
        exec "$@"
    ) >>"$LOG" 2>&1 </dev/null || rc=$?
    printf '<== exit %s\n' "$rc" >>"$LOG"
    return "$rc"
}

# Prints what failed and how to continue, then exits with the given code.
fail() {
    local code=$1
    shift
    step_failed_line
    out ''
    out '  Last 30 lines of output:'
    tail -n "+$((CMD_LINE + 1))" "$LOG" | tail -n 30 | sed -e $'s/\r$//' -e 's/^/    /'
    out "  Command:  $LAST_COMMAND"
    out "  Full log: $LOG"
    out ''
    local line
    for line in "$@"; do
        out "$line"
    done
    exit "$code"
}

retry_line() {
    local cmd='./setup.sh --yes'
    [ "$NO_MIGRATION" = 1 ] && cmd="$cmd --no-migration"
    [ "$NO_BUILD" = 1 ] && cmd="$cmd --no-build"
    [ "$NO_COMMIT" = 1 ] && cmd="$cmd --no-commit"
    RETRY="  $cmd"
}

fail_and_retry() {
    local code=$1
    retry_line
    fail "$code" 'Fix the problem, then run setup again:' "$RETRY"
}

step_baseline() {
    step_begin baseline
    if [ "$REPO_STATE" = none ]; then
        { run git init && run git symbolic-ref HEAD refs/heads/master; } || fail 11 'git init failed. Fix the problem and run setup again.'
        CREATED_REPO=1
    fi
    if ! run git add -A || ! run git commit -q -m "chore: import generated $NAME project"; then
        if [ "$CREATED_REPO" = 1 ] && [ -d .git ] && [ ! -L .git ]; then
            rm -rf .git
            fail 11 'Removed the git repository this run created.' \
                'Fix the cause (git identity, signing key), then run setup again.'
        fi
        fail 11 'Fix the cause (git identity, signing key), then run setup again.'
    fi
    step_ok
}

step_tools() {
    step_begin tools
    if [ -f src/backend/nuget.config ]; then
        run dotnet tool restore --configfile src/backend/nuget.config || fail_and_retry 6
    else
        run dotnet tool restore || fail_and_retry 6
    fi
    step_ok
}

step_restore() {
    step_begin restore
    run dotnet restore "src/backend/$NAME.slnx" || fail_and_retry 6
    step_ok
}

step_build() {
    step_begin build
    # A migration left by an earlier failed run must not be compiled into this build
    if [ "$NO_MIGRATION" = 0 ]; then
        clear_migrations
    fi
    run dotnet build "src/backend/$NAME.slnx" -c Release --no-restore || fail_and_retry 7
    step_ok
}

clear_migrations() {
    local dir="src/backend/$NAME.Infrastructure/Persistence/Migrations"
    if [ -d "$dir" ]; then
        rm -rf "${dir:?}"
    fi
}

step_migration() {
    step_begin migration
    clear_migrations
    if ! run dotnet ef migrations add Initial \
        --project "src/backend/$NAME.Infrastructure" \
        --startup-project "src/backend/$NAME.WebApi" \
        --output-dir Persistence/Migrations \
        --configuration Release --no-build; then
        clear_migrations
        fail_and_retry 8
    fi
    step_ok
}

step_tests() {
    step_begin tests
    run dotnet test "src/backend/$NAME.slnx" -c Release --no-build || fail_and_retry 9
    step_ok
}

step_cleanup() {
    step_begin cleanup
    LAST_COMMAND='rm -f setup.sh setup.ps1'
    CMD_LINE=$(wc -l <"$LOG" | tr -d ' ')
    printf '$ %s\n' "$LAST_COMMAND" >>"$LOG"
    rm -f setup.sh setup.ps1 >>"$LOG" 2>&1 || fail 5 'Could not remove setup.sh and setup.ps1: delete them by hand.'
    step_ok
}

# The init commit holds only what setup changed (the migration and the removed setup
# scripts), so unrelated edits or untracked files in the tree never ride along.
COMMIT_PATHS=()
COMMIT_STATE=''

collect_commit_paths() {
    local p
    COMMIT_PATHS=()
    for p in "src/backend/$NAME.Infrastructure/Persistence/Migrations" setup.sh setup.ps1; do
        if [ -e "$p" ] || git ls-files --error-unmatch -- "$p" >/dev/null 2>&1; then
            COMMIT_PATHS+=("$p")
        fi
    done
}

commit_help() {
    local paths
    paths=$(quote_command "${COMMIT_PATHS[@]}")
    printf '%s\n' \
        "$NAME is set up but not committed: git commit failed." \
        'Fix the cause (for example unlock your signing key), then run:' \
        "  git add -A -- $paths" \
        "  git commit -m \"chore: initialize $NAME\" -- $paths"
}

step_commit() {
    step_begin commit
    collect_commit_paths
    if [ "${#COMMIT_PATHS[@]}" -eq 0 ]; then
        COMMIT_STATE='nothing'
        step_ok
        return 0
    fi
    run git add -A -- "${COMMIT_PATHS[@]}" || fail 11 "$(commit_help)"
    if git diff --cached --quiet -- "${COMMIT_PATHS[@]}" 2>/dev/null; then
        COMMIT_STATE='nothing'
        step_ok
        return 0
    fi
    run git commit -q -m "chore: initialize $NAME" -- "${COMMIT_PATHS[@]}" || fail 11 "$(commit_help)"
    COMMIT_STATE='done'
    if [ -n "$(git status --porcelain --untracked-files=normal 2>/dev/null)" ]; then
        COMMIT_STATE='partial'
    fi
    step_ok
}

# ===========================================================================
# Main
# ===========================================================================

on_interrupt() {
    trap - INT TERM
    printf '\n'
    out 'Interrupted.'
    if [ -n "$LOG" ]; then
        out "Log: $LOG"
        out 'Run ./setup.sh again to continue.'
    fi
    exit 130
}

# set -e stopped the script outside the handled failures: say where.
on_err() {
    local status=$?
    trap - ERR
    out ''
    if [ "$STEP_K" -gt 0 ]; then
        out "Internal error during [$STEP_K/$STEP_COUNT] $STEP_TITLE (exit status $status)."
    else
        out "Internal error (exit status $status)."
    fi
    [ -n "$LOG" ] && out "Log: $LOG"
    exit 1
}

summary() {
    duration $((SECONDS - START))
    out ''
    ok "$NAME is ready (set up in $DUR)"
    out ''
    if [ "$NO_MIGRATION" = 1 ]; then
        out '  Migration   skipped (--no-migration)'
    else
        out "  Migration   src/backend/$NAME.Infrastructure/Persistence/Migrations (Initial)"
    fi
    if [ "$NO_BUILD" = 1 ]; then
        out '  Tests       skipped (--no-build)'
    else
        out '  Tests       passed'
    fi
    if [ "$USE_GIT" = 0 ]; then
        out '  Commit      skipped (no git repository of its own)'
    elif [ "$NO_COMMIT" = 1 ]; then
        out '  Commit      not committed (--no-commit): review with git status, then commit'
    elif [ "$COMMIT_STATE" = nothing ]; then
        out '  Commit      nothing to commit'
    else
        out "  Commit      $(git rev-parse --short HEAD 2>/dev/null) chore: initialize $NAME"
        if [ "$COMMIT_STATE" = partial ]; then
            out '              Other uncommitted changes were left out: review them with git status'
        fi
    fi
    out ''
    out 'Start the app (Docker must be running):'
    out "  dotnet run --project src/backend/$NAME.AppHost"
    out ''
    out 'Next: docs/development.md for the daily workflow, docs/before-you-ship.md before deploying.'
    out "Log: $LOG"
}

main() {
    local s dir tmp
    parse_args "$@"
    dir=$(cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
    cd -- "$dir"
    trap on_interrupt INT TERM
    trap on_err ERR

    out "$NAME setup"
    out ''
    check_prerequisites
    if [ "$ERRORS" -gt 0 ]; then
        out ''
        out "Prerequisites: $ERRORS problem(s). Nothing was changed."
        exit 3
    fi

    plan_steps
    print_plan
    confirm_plan

    tmp=${TMPDIR:-/tmp}
    LOG=$(mktemp "${tmp%/}/myproject-setup.XXXXXX") || {
        out 'Could not create a log file in the temp folder.'
        exit 1
    }
    out ''
    out "Setting up (log: $LOG)"
    for s in $STEPS; do
        "step_$s"
    done
    summary
}

main "$@"
