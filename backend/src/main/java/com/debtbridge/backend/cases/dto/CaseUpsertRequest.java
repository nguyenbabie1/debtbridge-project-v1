package com.debtbridge.backend.cases.dto;

import com.debtbridge.backend.cases.CaseCategory;
import com.debtbridge.backend.cases.CaseType;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record CaseUpsertRequest(
        @NotNull(message = "Loại hồ sơ không được để trống")
        CaseType caseType,

        @NotNull(message = "Danh mục không được để trống")
        CaseCategory category,

        @NotBlank(message = "Tiêu đề hồ sơ không được để trống")
        @Size(min = 10, max = 180, message = "Tiêu đề hồ sơ phải từ 10 đến 180 ký tự")
        String title,

        @NotBlank(message = "Nội dung câu chuyện & lý do hỗ trợ không được để trống")
        @Size(min = 30, max = 5000, message = "Mô tả chi tiết phải từ 30 đến 5000 ký tự")
        String story,

        @NotBlank(message = "Khu vực (Quận/Huyện, Tỉnh/Thành phố) không được để trống")
        @Size(min = 3, max = 150, message = "Khu vực phải từ 3 đến 150 ký tự")
        String provinceDistrict,

        @NotNull(message = "Mức tiền cần hỗ trợ không được để trống")
        @Min(value = 500_000, message = "Mức tiền cần hỗ trợ tối thiểu là 500.000 VNĐ")
        @Max(value = 2_000_000_000L, message = "Mức tiền cần hỗ trợ tối đa là 2.000.000.000 VNĐ")
        Long targetAmount,

        @NotNull(message = "Hạn khẩn cấp không được để trống")
        @Future(message = "Hạn hỗ trợ phải nằm trong tương lai")
        OffsetDateTime deadlineAt
) {
}
