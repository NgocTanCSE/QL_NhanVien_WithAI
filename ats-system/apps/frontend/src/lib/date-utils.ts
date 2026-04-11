/**
 * Định dạng ngày tháng an toàn cho UI
 * @param dateString - Chuỗi ngày tháng từ API
 * @param fallback - Giá trị mặc định nếu ngày không hợp lệ (mặc định: "Không giới hạn")
 */
export function formatDate(dateString: string | null | undefined, fallback: string = "Không giới hạn"): string {
  if (!dateString) return fallback;
  
  try {
    const date = new Date(dateString);
    // Kiểm tra tính hợp lệ của Date Object
    if (isNaN(date.getTime())) {
      return fallback;
    }
    
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  } catch (error) {
    return fallback;
  }
}
