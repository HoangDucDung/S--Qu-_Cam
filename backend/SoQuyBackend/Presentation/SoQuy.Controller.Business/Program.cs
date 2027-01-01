using SoQuy.Controller.Base.AppCoreFactory;
using SoQuy.Controller.Base.Constants;
using Project.SoQuy.Application;
using Project.SoQuy.Domain;
using Project.SoQuy.Host.Base.Base.Bases;
using Project.SoQuy.Host.Base.Base.Configs;
using Project.SoQuy.Host.Base.Base.Configurations;
using Project.SoQuy.Infrastructure.MySql;
using Project.SoQuy.Infrastructure.MySql.Configurations;
using System.Reflection;
using Microsoft.Extensions.FileProviders;
using Project.SoQuy.Cache;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Integration.Google;
using Project.SoQuy.Integration.Apple;
using Project.SoQuy.Integration.Email;
using Project.SoQuy.Storage;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddBaseConfiguration(
            [
                ConfigJsonName.Auth,
                ConfigJsonName.Email,
                ConfigJsonName.Connection,
                ConfigJsonName.Elastic,
                ConfigJsonName.Cache,
                ConfigJsonName.Google,
                ConfigJsonName.Apple,
                ConfigJsonName.Storage,
                ConfigJsonName.AccountDeletion,
            ]);

var docName = RedocName.Business;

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

// Add services to the container.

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
builder.Services.AddBusinessServiceFactory();
builder.Services.AddBusinessMySqlFactory();
builder.Services.AddBusinessDomainFactory();
builder.Services.AddStorageFactory();
builder.Services.AddGoogleFactory();
builder.Services.AddAppleFactory();

// Đăng ký các options
builder.Services.GetEmailConfig(builder.Configuration);
builder.Services.AddEmailFactory();
builder.Services.GetConnectionConfig(builder.Configuration);
builder.Services.GetElasticConfig(builder.Configuration);
builder.Services.GetRedisOptions(builder.Configuration);
builder.Services.GetGoogleConfig(builder.Configuration);
builder.Services.GetAppleConfig(builder.Configuration);
builder.Services.GetStorageConfig(builder.Configuration, builder.Environment.ContentRootPath);
builder.Services.GetAccountDeletionConfig(builder.Configuration);

// Cấu hình cache
builder.Services.AddCacheFactory(builder.Configuration);

// Đăng ký AutoMapper
builder.Services.AddAutoMapper(cfg =>
{
    cfg.AddProfile<SoQuyAutoMapper>();
});

var app = builder.Build();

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

// Phục vụ ảnh dạng tệp tĩnh dưới /media/<khu>/<userId>/<tệp> — bảo vệ dựa trên tên tệp GUID
// không đoán được. Không bật directory browsing.
var storageConfig = app.Services.GetRequiredService<IStorageConfig>();
Directory.CreateDirectory(storageConfig.RootPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(storageConfig.RootPath),
    RequestPath = storageConfig.PublicBaseUrl
});

app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
