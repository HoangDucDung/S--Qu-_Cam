using AutoMapper;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Models.Business;

namespace Project.SoQuy.Application
{
    /// <summary>
    /// Cấu hình AutoMapper cho toàn hệ thống — NƠI DUY NHẤT khai báo map DTO ↔ DTO, DTO → entity / model, entity / model → DTO.
    /// Service chỉ gọi <c>Mapper.Map</c>; giá trị nghiệp vụ (UserId, trạng thái, giờ hệ thống…) gán SAU khi map.
    /// DTO lấy dữ liệu từ nhiều nguồn → record nguồn ghép ở <c>Mappings/</c>, mỗi record một file (VD <c>XxxSource</c>).
    /// Mọi map phải qua được <c>AssertConfigurationIsValid</c> (test SoQuyAutoMapperTests): trường đích không map phải Ignore rõ ràng.
    /// </summary>
    public class SoQuyAutoMapper : Profile
    {
        public SoQuyAutoMapper()
        {
            AuthMapping();
            UserMapping();
        }

        /// <summary>
        /// Cấu hình mapping cho auth
        /// </summary>
        private void AuthMapping()
        {
            CreateMap<InfoToken, AuthResponseDto>()
                .ForMember(d => d.RequiresTwoFactor, o => o.Ignore());
        }

        /// <summary>
        /// Người dùng: hồ sơ của mình
        /// </summary>
        private void UserMapping()
        {
            CreateMap<UserEntity, UserInfoDto>()
                .ForMember(d => d.UserId, o => o.MapFrom(s => s.Id))
                .ForMember(d => d.UserName, o => o.MapFrom(s => s.UserName ?? string.Empty))
                .ForMember(d => d.HasPassword, o => o.MapFrom(s => !string.IsNullOrEmpty(s.PasswordHash)))
                // phiên bản hiện hành do máy chủ quyết định (hằng), phiên bản đã đồng ý lấy từ entity
                .ForMember(d => d.LegalVersion, o => o.MapFrom(_ => LegalConstants.CurrentVersion));

            // Ảnh đại diện tải lên → kiểm tra chung ở IImageUploadManager
            CreateMap<AvatarUploadDto, ImageUploadFile>();
        }

    }
}
