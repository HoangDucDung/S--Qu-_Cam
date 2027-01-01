using Microsoft.EntityFrameworkCore;
using SoQuy.Controller.Base.AppCoreFactory;
using SoQuy.Controller.Base.Constants;
using Project.SoQuy.Application;
using Project.SoQuy.Host.Base.Base.Bases;
using Project.SoQuy.Host.Base.Base.Configs;
using Project.SoQuy.Host.Base.Base.Configurations;
using Project.SoQuy.Infrastructure.MySql.Configurations;
using Project.SoQuy.Integration.Google;
using Project.SoQuy.Integration.Apple;
using Project.SoQuy.Integration.Email;
using Project.SoQuy.Domain;
using Project.SoQuy.Infrastructure.MySql;
using System.Reflection;
using Project.SoQuy.Cache;
using Project.SoQuy.Infrastructure.MySql.Context;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddBaseConfiguration(
            [
                ConfigJsonName.Auth,
                ConfigJsonName.Email,
                ConfigJsonName.Connection,
                ConfigJsonName.Elastic,
                ConfigJsonName.Google,
                ConfigJsonName.Apple,
                ConfigJsonName.Cache,
            ]);

var docName = RedocName.Auth;

// Add services to the container.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

builder.Services.AddControllers().AddApiValidation();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
// Thêm dịch vụ tạo tài liệu API
builder.Services.AddAPIDocument(Assembly.GetExecutingAssembly().GetName().Name ?? "", docName);

// Đăng ký cấu hình Dbcontext
builder.Services.AddMySqlConfiguration(builder.Configuration);
// Đăng ký cấu hình Identity
builder.Services.AddMySqlIdentity();

// Cấu hình JWT Authentication (Phải đặt SAU Identity để JWT làm Default Scheme)
JwtConfiguration.ConfigureJwt(builder.Services, builder.Configuration);

// Đăng ký các service tùy chỉnh
builder.Services.AddBaseAppFactory();
builder.Services.AddBaseMySqlFactory();
builder.Services.AddAuthServiceFactory();
builder.Services.AddAuthDomainFactory();
builder.Services.AddAuthMySqlFactory();

// Đăng ký các options
builder.Services.GetAuthConfig(builder.Configuration);
builder.Services.GetEmailConfig(builder.Configuration);
builder.Services.GetConnectionConfig(builder.Configuration);
builder.Services.GetElasticConfig(builder.Configuration);
builder.Services.GetRedisOptions(builder.Configuration);

// Cấu hình cache
builder.Services.AddCacheFactory(builder.Configuration);

// Đăng ký cấu hình tích hợp
builder.Services.GetGoogleConfig(builder.Configuration);
builder.Services.AddGoogleFactory();
builder.Services.GetAppleConfig(builder.Configuration);
builder.Services.AddAppleFactory();
// Gửi mã xác thực qua email. Hộp thư dự án: điền EmailConfig:SmtpPass (mật khẩu ứng dụng Gmail) trong
// Config/Email.json; chưa điền ở Development → mã in ra log "[DEV EMAIL]".
builder.Services.AddEmailFactory();

// Đăng ký AutoMapper
builder.Services.AddAutoMapper(cfg =>
{
    cfg.AddProfile<SoQuyAutoMapper>();
});

var app = builder.Build();

// Luôn cho run migratiton khi build app
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<SoQuyDbContext>();
    // Lệnh này sẽ tự động đọc các file Migration và tạo/cập nhật DB nếu chưa có
    dbContext.Database.Migrate();
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Sử dụng middleware tùy chỉnh
app.MiddlewareRegistration();

// Configure the HTTP request pipeline.
//if (app.Environment.IsDevelopment())
app.UseAPIDocument(docName);

// app.UseHttpsRedirection();

app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
