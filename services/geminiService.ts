import { GoogleGenAI, Part } from "@google/genai";
import { QueryResult, UploadedFile, ChatMessage } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function generateAnswerFromDocuments(
  query: string,
  sortedFiles: UploadedFile[],
  chatHistory: ChatMessage[]
): Promise<QueryResult> {
    const model = 'gemini-2.5-pro';
    const MAX_CONTEXT_CHARS = 50000; // Giới hạn ký tự để tránh vượt quota
    let currentChars = 0;
    let contextTruncated = false;


    // Limit history to the last 4 messages (2 user, 2 bot) to keep context relevant and prompt size manageable
    const recentHistory = chatHistory.slice(-4);

    const parts: Part[] = [
        {
            text: `Bạn là một trợ lý hỏi đáp thông minh. Nhiệm vụ của bạn là trả lời câu hỏi của người dùng CHỈ dựa trên ngữ cảnh được cung cấp từ một hoặc nhiều tài liệu.
            Các tài liệu được sắp xếp từ mới nhất đến cũ nhất. Nếu bạn tìm thấy thông tin mâu thuẫn, bạn BẮT BUỘC phải ưu tiên thông tin từ tài liệu mới nhất.
            Đồng thời, hãy xem xét lịch sử trò chuyện gần đây để biết ngữ cảnh trong các câu hỏi tiếp theo.
            Câu trả lời của bạn PHẢI bằng tiếng Việt.
            
            Phản hồi của bạn BẮT BUỘC phải là một đối tượng JSON có cấu trúc sau:
            {
              "answer": "Câu trả lời chi tiết của bạn cho câu hỏi, bằng tiếng Việt.",
              "source_document": "Tên tệp của tài liệu chứa thông tin phù hợp nhất. Ví dụ: 'bao_cao_q3.pdf'. Có thể là null nếu không có nguồn cụ thể nào là chính xác nhất.",
              "source_page_number": "Số trang trong tài liệu đó chứa thông tin phù hợp nhất. Ví dụ: 5. Có thể là null.",
              "sources": ["danh_sach_tat_ca_ten_tep_tai_lieu_nguon_da_su_dung.pdf"]
            }

            Nếu ngữ cảnh không chứa câu trả lời, trường "answer" phải nêu rõ điều đó và các trường khác có thể là null. Không sử dụng kiến thức bên ngoài.
            `
        },
    ];

    if (recentHistory.length > 0) {
        parts.push({ text: `\n--- LỊCH SỬ TRÒ CHUYỆN GẦN ĐÂY (để tham khảo) ---` });
        for (const message of recentHistory) {
            if (message.type === 'user') {
                parts.push({ text: `\nNGƯỜI DÙNG: ${message.content}` });
            } else if (message.type === 'bot') {
                parts.push({ text: `\nTRỢ LÝ: ${message.content}` });
            }
        }
        parts.push({ text: `\n--- KẾT THÚC LỊCH SỬ TRÒ CHUYỆN ---` });
    }

    parts.push({ text: `\n\n--- CÂU HỎI HIỆN TẠI CỦA NGƯỜI DÙNG ---
                         \n"${query}"` 
                      });

    parts.push({ text: `\n\n--- BẮT ĐẦU TÀI LIỆU ---` });
    
    // Add document pages text to the prompt, respecting the character limit
    for (const file of sortedFiles) {
        if (currentChars > MAX_CONTEXT_CHARS) {
            contextTruncated = true;
            break;
        }
        const fileHeader = `\n\n--- BẮT ĐẦU TÀI LIỆU: ${file.file.name} (Tải lên lúc ${file.uploadDate.toISOString()}) ---`;
        parts.push({ text: fileHeader });
        currentChars += fileHeader.length;

        for (const page of file.pages) {
            if (currentChars >= MAX_CONTEXT_CHARS) {
                contextTruncated = true;
                break;
            }
            const pageText = `\n- VĂN BẢN TRANG ${page.pageNumber}:\n${page.text}`;
            
            if (currentChars + pageText.length > MAX_CONTEXT_CHARS) {
                const remainingChars = MAX_CONTEXT_CHARS - currentChars;
                if (remainingChars > 100) { // Only add a meaningful chunk
                     parts.push({ text: pageText.substring(0, remainingChars) + '... [NỘI DUNG ĐÃ ĐƯỢC RÚT GỌN]' });
                }
                contextTruncated = true;
                break; 
            }
            
            parts.push({ text: pageText });
            currentChars += pageText.length;
        }

        if (contextTruncated) {
             parts.push({ text: `--- KẾT THÚC TÀI LIỆU (ĐÃ RÚT GỌN): ${file.file.name} ---` });
             break;
        } else {
             const fileFooter = `--- KẾT THÚC TÀI LIỆU: ${file.file.name} ---`;
             parts.push({ text: fileFooter });
             currentChars += fileFooter.length;
        }
    }
    
    if (contextTruncated) {
        parts.push({ text: `\n\nLƯU Ý: Ngữ cảnh từ các tài liệu đã được rút gọn để phù hợp với giới hạn đầu vào. Câu trả lời có thể không đầy đủ nếu thông tin liên quan nằm trong phần đã bị cắt bỏ của các tài liệu cũ hơn.` });
    }

    parts.push({text: `--- KẾT THÚC TÀI LIỆU ---`});


    const response = await ai.models.generateContent({
        model: model,
        contents: { parts: parts },
        config: {
            responseMimeType: "application/json",
        }
    });
    
    const responseText = response.text;
    let parsedResponse;
    try {
        const cleanedJson = responseText.replace(/^```json\s*/, '').replace(/```$/, '');
        parsedResponse = JSON.parse(cleanedJson);
    } catch (e) {
        console.error("Failed to parse JSON response:", responseText, e);
        // Fallback if the model doesn't return valid JSON
        return {
            answer: responseText || "Model trả về phản hồi không hợp lệ. Vui lòng thử lại.",
            sources: sortedFiles.map(f => f.file.name),
            sourceFile: null,
            sourcePageNumber: null,
            uploadDate: null,
        };
    }

    let sourceFile: string | null = parsedResponse.source_document || null;
    let sourcePageNumber: number | null = parsedResponse.source_page_number || null;
    let uploadDate: Date | null = null;
    
    if (sourceFile) {
        const fileMatch = sortedFiles.find(f => f.file.name === sourceFile);
        if (fileMatch) {
            uploadDate = fileMatch.uploadDate;
        }
    }

    return {
        answer: parsedResponse.answer || "Không thể tìm thấy câu trả lời từ các tài liệu được cung cấp.",
        sources: parsedResponse.sources || [],
        sourceFile,
        sourcePageNumber,
        uploadDate,
    };
}