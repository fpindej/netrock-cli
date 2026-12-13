// @feature auth
using MyProject.Infrastructure.Features.Authentication.Models;
// @end
using NetArchTest.Rules;

namespace MyProject.Architecture.Tests;

/// <summary>
// @feature jobs
/// Pins the tenant scope seam: only the recurring job dispatcher may switch a DI scope to the
/// system scope, so request code can never enter it.
// @end
// @feature !jobs
/// Pins the tenant scope seam: nothing may switch a DI scope to the system scope, so request code
/// can never enter it.
// @end
/// </summary>
public class TenancyTests
{
    // @feature !auth
    private static readonly System.Reflection.Assembly InfrastructureAssembly = typeof(Infrastructure.Persistence.Extensions.ApplicationBuilderExtensions).Assembly;
    // @end
    // @feature auth
    private static readonly System.Reflection.Assembly InfrastructureAssembly = typeof(ApplicationUser).Assembly;
    // @end

    private const string SetterTypeName = "MyProject.Infrastructure.Tenancy.ITenantScopeSetter";
    private const string ContextTypeName = "MyProject.Infrastructure.Tenancy.TenantContext";
    // @feature jobs
    private const string DispatcherTypeName = "MyProject.Infrastructure.Features.Jobs.Extensions.ApplicationBuilderExtensions";
    // @end

    [Fact]
    // @feature jobs
    public void TenantScopeSetter_IsOnlyUsedByJobDispatcherAndTenantContext()
    // @end
    // @feature !jobs
    public void TenantScopeSetter_IsOnlyUsedByTenantContext()
    // @end
    {
        // Compiler-generated nested types (async state machines, closures) are attributed to
        // their declaring type, so a dependency hidden inside an async method still counts.
        var dependents = Types.InAssembly(InfrastructureAssembly)
            .That()
            .HaveDependencyOn(SetterTypeName)
            .GetTypes()
            .Select(t => OutermostTypeName(t.FullName ?? t.Name))
            .Where(name => name != SetterTypeName)
            .Distinct()
            .Order(StringComparer.Ordinal)
            .ToList();

        // @feature jobs
        Assert.Equal(new[] { DispatcherTypeName, ContextTypeName }.Order(StringComparer.Ordinal), dependents);
        // @end
        // @feature !jobs
        Assert.Equal([ContextTypeName], dependents);
        // @end
    }

    [Fact]
    // @feature jobs
    public void SystemScope_IsOnlyReferencedByJobDispatcher()
    // @end
    // @feature !jobs
    public void SystemScope_IsNeverReferenced()
    // @end
    {
        // NetArchTest resolves dependencies per type, and many types legitimately depend on
        // TenantScope, so this scans IL for references to the TenantScope.System getter.
        var assemblies = new[]
        {
            InfrastructureAssembly,
            typeof(Application.Tenancy.TenantScope).Assembly,
            typeof(Program).Assembly
        };

        var referencingTypes = assemblies
            .SelectMany(a => IlScanner.FindTypesReferencing(a.Location, method =>
                method.Name == "get_System"
                && IlScanner.DeclaringTypeName(method) == "MyProject.Application.Tenancy.TenantScope"))
            .Distinct()
            .ToList();

        // @feature jobs
        // Exact match: a new caller fails the test, and so does a scan that stops finding the
        // dispatcher, so the check can never pass vacuously.
        Assert.Equal([DispatcherTypeName], referencingTypes);
        // @end
        // @feature !jobs
        Assert.Empty(referencingTypes);
        // @end
    }

    [Theory]
    [InlineData(SetterTypeName)]
    [InlineData(ContextTypeName)]
    public void TenancyImplementationTypes_AreNotPublic(string typeName)
    {
        var type = InfrastructureAssembly.GetType(typeName);

        Assert.NotNull(type);
        Assert.False(type.IsPublic);
    }

    private static string OutermostTypeName(string fullName)
    {
        var separator = fullName.IndexOfAny(['+', '/']);
        return separator < 0 ? fullName : fullName[..separator];
    }
}
