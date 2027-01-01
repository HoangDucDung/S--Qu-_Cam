using Project.SoQuy.Domain.Entities.Base;
using Project.SoQuy.Domain.Share.Enums.AccountDeletions;

namespace Project.SoQuy.Domain.Entities.AccountDeletions
{
    /// <summary>
    /// Yêu cầu xóa tài khoản, cũng là hàng đợi việc của tác vụ nền. Sống lâu hơn dòng tài khoản nên không có khóa ngoại tới tài khoản;
    /// <c>Id</c> là mã duy nhất được ghi vào log. Mọi mốc thời gian là UTC, do nơi gọi gán. Trạng thái chỉ đổi bằng câu <c>UPDATE</c> có điều kiện
    /// ở repository, không sửa qua entity.
    /// </summary>
    public class AccountDeletionRequestEntity : BaseEntity
    {
        /// <summary>
        /// Tài khoản. Về null khi <see cref="AccountDeletionStatus.Completed"/>
        /// </summary>
        public Guid? UserId { get; set; }

        /// <summary>
        /// Cột sinh ở DB: bằng <see cref="UserId"/> khi đang chờ, còn lại null. Khóa duy nhất trên cột này bảo đảm mỗi tài khoản có tối đa một
        /// yêu cầu đang chờ
        /// </summary>
        public Guid? PendingUserId { get; private set; }

        /// <summary>
        /// Trạng thái
        /// </summary>
        public AccountDeletionStatus Status { get; set; } = AccountDeletionStatus.Pending;

        /// <summary>
        /// Gửi từ ứng dụng hay trang web
        /// </summary>
        public AccountDeletionSource Source { get; set; }

        /// <summary>
        /// Lúc ghi nhận yêu cầu
        /// </summary>
        public DateTime RequestedAt { get; set; }

        /// <summary>
        /// Ngày xóa hẳn. Không bao giờ sửa
        /// </summary>
        public DateTime ScheduledDeletionAt { get; set; }

        /// <summary>
        /// Lúc người dùng chọn giữ tài khoản
        /// </summary>
        public DateTime? CancelledAt { get; set; }

        /// <summary>
        /// Lúc dữ liệu bị xóa hẳn
        /// </summary>
        public DateTime? DataDeletedAt { get; set; }

        /// <summary>
        /// Lúc xong mọi việc, hoặc lúc bỏ cuộc (xem <see cref="FailedSteps"/>)
        /// </summary>
        public DateTime? CompletedAt { get; set; }

        /// <summary>
        /// Lúc gửi email ghi nhận, null = chưa gửi
        /// </summary>
        public DateTime? RequestEmailSentAt { get; set; }

        /// <summary>
        /// Lúc gửi email xóa xong, null = chưa gửi
        /// </summary>
        public DateTime? CompletionEmailSentAt { get; set; }

        /// <summary>
        /// Dữ liệu giữ tạm để dọn bên ngoài sau khi tài khoản đã mất, đã mã hóa. Chỉ có khi <see cref="AccountDeletionStatus.DataDeleted"/>
        /// </summary>
        public string? CleanupPayload { get; set; }

        /// <summary>
        /// Lúc tác vụ nền cần xem lại, null = không còn việc
        /// </summary>
        public DateTime? NextAttemptAt { get; set; }

        /// <summary>
        /// Số lần lỗi liên tiếp của việc hiện tại
        /// </summary>
        public int AttemptCount { get; set; }

        /// <summary>
        /// Bản chạy đang giữ việc thì giữ tới lúc này
        /// </summary>
        public DateTime? LeaseUntil { get; set; }

        /// <summary>
        /// Việc còn dở khi bỏ cuộc ở ngày 20
        /// </summary>
        public DeletionCleanupSteps FailedSteps { get; set; }
    }
}
