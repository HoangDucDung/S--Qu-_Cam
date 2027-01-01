using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Host.Base.Base.Configs;
using System.Text;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Extension;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using System.Security.Claims;

namespace Project.SoQuy.Host.Base.Base.Configurations
{
    public static class JwtConfiguration
    {
        public static void ConfigureJwt(this IServiceCollection services, IConfiguration configuration)
        {
            // Cấu hình JWT Authentication
            var authConfig = configuration.GetSection(ConfigKeyConstant.AuthConfig).Get<AuthConfig>();

            if(authConfig == null) throw new AuthException("AuthConfig không tồn tại trong cấu hình.");

            var secretKey = authConfig.SecretKey;

            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey!)),
                    ValidateIssuer = true,
                    ValidIssuer = authConfig.Issuer,
                    ValidateAudience = true,
                    ValidAudience = authConfig.Audience,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
                options.Events = new JwtBearerEvents
                {
                    OnMessageReceived = context =>
                    {
                        var token = context.Request.Headers.Authorization.FirstOrDefault()
                                 ?? context.Request.Headers["Authentication"].FirstOrDefault()
                                 ?? string.Empty;

                        if (token.HasValue() && token.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                        {
                            context.Token = token["Bearer ".Length..].Trim();
                        }
                        return Task.CompletedTask;
                    },
                    // Token còn hạn nhưng tài khoản đã bị khoá (kiểm duyệt "ban") hoặc đã xoá → 401 ngay, không chờ token hết hạn.
                    OnTokenValidated = async context =>
                    {
                        var checker = context.HttpContext.RequestServices.GetService<IAccountStatusChecker>();
                        var id = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                        if (checker is null || !Guid.TryParse(id, out var userId)) return;
                        if (await checker.IsSuspendedAsync(userId, context.HttpContext.RequestAborted))
                            context.Fail(ErrorMessage.AccountSuspended);
                    }
                };
            });
        }
    }
}
