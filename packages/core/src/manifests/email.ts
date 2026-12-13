import { registerManifest } from '../features/manifest.js';

/** Registers the email feature manifest - SMTP service, Liquid template rendering, and base layout. */
export function registerEmailManifest(): void {
	registerManifest({
		featureId: 'email',
		files: [
			// Application - Email interfaces and data types
			{
				path: 'src/backend/MyProject.Application/Features/Email/EmailMessage.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Email/IEmailService.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Email/IEmailTemplateRenderer.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Email/ITemplatedEmailSender.cs',
				templated: false
			},

			// Infrastructure - Email services and configuration
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Extensions/ServiceCollectionExtensions.cs',
				templated: true
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Jobs/EmailDeliveryJob.cs',
				templated: true
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Options/EmailOptions.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Services/BackgroundEmailService.cs',
				templated: true
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Services/FluidEmailTemplateRenderer.cs',
				templated: true
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Services/NoOpEmailService.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Services/SmtpEmailService.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Services/TemplatedEmailSender.cs',
				templated: false
			},

			// Infrastructure - Base email template layout
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Templates/_base.liquid',
				templated: false
			},

			// Tests - Email services
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Extensions/EmailServiceRegistrationTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/BackgroundEmailServiceTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/EmailDeliveryJobTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/FluidEmailTemplateRendererTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/SmtpEmailServiceTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/TemplatedEmailSenderTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Validation/EmailOptionsValidationTests.cs',
				templated: false
			},

			// Email template member access
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Email/Services/AllowListMemberAccessStrategy.cs',
				templated: false
			},

			// Tests - Email
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Fixtures/CapturingLogger.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/AllowListMemberAccessStrategyTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/NoOpEmailServiceTests.cs',
				templated: false
			}
		]
	});
}
