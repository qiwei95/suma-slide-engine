import Foundation
import FoundationModels

struct Request: Decodable {
    let transcript: String
    let original: String
    let instruction: Bool
}

do {
    let r = try JSONDecoder().decode(Request.self, from: FileHandle.standardInput.readDataToEndOfFile())
    guard case .available = SystemLanguageModel.default.availability else {
        throw NSError(domain: "本机 Apple Intelligence 暂时不可用", code: 1)
    }
    let shorten = r.instruction && r.transcript.range(
        of: "(讲短|讲简短|讲少|[缩改写剪删压]短|短一点|短一些|短点|精简|简短|浓缩|缩成|压缩|shorten|shorter|concise)",
        options: [.regularExpression, .caseInsensitive]
    ) != nil && r.transcript.range(of: "(不要|别|不用|不需要).{0,3}(缩短|讲短|精简|压缩|改短)", options: .regularExpression) == nil
    let style = "用马来西亚华语写一段讲师上课时能直接讲的话。用简体中文。保留原有英语术语和准确数字。只输出讲稿，省略标题、说明和点评。"
    let action: String
    if shorten && r.original.count <= 55 {
        action = "你是口语编辑。短句只删赘词。保留原文的提问、用途和语气，不要回答问题或另加理由、结论和效果。"
    } else if shorten {
        action = "你要把一段长讲稿缩写成短讲稿。删掉铺垫、重复和不影响意思的句子。用自己的话概括，优先保留讲师指定的例子和重点。"
    } else {
        action = "你是讲师的口述稿编辑。按讲师的要求润色，保留原意和语气，不添加事实。"
    }
    let editor = LanguageModelSession(instructions: action + style)
    var prompt: String
    if r.instruction {
        let limit = max(8, r.original.count * 2 / 3)
        let goal = shorten && r.original.count > 55 ? "如果讲师没有指定长度，请写成约 \(limit) 个字符以内的短稿。只保留最重要的两三句话。" : ""
        prompt = "讲师要求：\(r.transcript)\n\(goal)\n待编辑的原稿：\n<稿件>\n\(r.original)\n</稿件>\n请根据讲师要求，写出修改后的口语稿。"
    } else {
        prompt = "整理以下新口述。只删无意义的重复和嗯啊，修正标点，保留原话的意思。不要扩写。\n" + r.transcript
    }
    let out = try await editor.respond(to: prompt, options: GenerationOptions(samplingMode: .greedy, maximumResponseTokens: 1600))
    print(out.content)
} catch {
    if case LanguageModelSession.GenerationError.guardrailViolation = error { exit(23) }
    exit(1)
}
