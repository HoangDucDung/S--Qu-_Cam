using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Host.Base.Base.Configs;
using System.Text;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Extension;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using System.IdentityModel.Tokens.Jwt;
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
                    // Token còn hạn nhưng tài khoản bị khoá / đã xoá, hoặc phiên đã đăng xuất → 401 ngay, không chờ token hết hạn.
                    // Token cũ chưa có sid cũng bị từ chối; app tự làm mới để lấy token có sid.
                    OnTokenValidated = async context =>
                    {
                        var checker = context.HttpContext.RequestServices.GetRequiredService<IAccountStatusChecker>();
                        if (!Guid.TryParse(context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var userId)
                            || !Guid.TryParse(context.Principal?.FindFirst(JwtRegisteredClaimNames.Sid)?.Value, out var sessionId))
                        {
                            context.Fail(ErrorMessage.Unauthorized);
                            return;
                        }

                        var status = await checker.GetSessionStatusAsync(userId, sessionId, context.HttpContext.RequestAborted);
                        if (status != SessionStatus.Active)
                            context.Fail(status == SessionStatus.Suspended ? ErrorMessage.AccountSuspended : ErrorMessage.Unauthorized);
                    }
                };
            });
        }
    }
}
