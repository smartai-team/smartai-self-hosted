#if targetEnvironment(macCatalyst)
import AVFoundation
import Combine
import Speech

/// One utterance edits a draft. Neither a partial transcript nor a final result
/// is authorization to run a command, share a window, or approve a step.
@MainActor final class MacVoiceCommand: ObservableObject {
    @Published private(set) var listening = false
    @Published private(set) var transcript = ""
    @Published private(set) var notice = ""
    private var generation = UUID()
    private var worker: Task<Void, Never>?
    private var audio: AVAudioEngine?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var recognition: SFSpeechRecognitionTask?
    private var recognizer: SFSpeechRecognizer?
    private var deliver: ((String) -> Void)?

    func begin(current: @escaping @MainActor () -> Bool, deliver: @escaping (String) -> Void) {
        guard !listening, current() else { return }
        let id = UUID()
        generation = id
        self.deliver = deliver
        listening = true
        transcript = ""
        notice = "Checking on-device dictation…"
        worker = Task {
            guard generation == id else { return }
            guard current() else { cancel(); return }
            guard let speech = SFSpeechRecognizer(), speech.supportsOnDeviceRecognition else {
                cancel("On-device dictation is unavailable for this language. Type your task instead.")
                return
            }
            let auth = await withCheckedContinuation { c in
                SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0) }
            }
            guard generation == id else { return }
            guard current(), auth == .authorized else {
                cancel("Allow Speech Recognition in System Settings or type your task.")
                return
            }
            let permitted = await AVAudioApplication.requestRecordPermission()
            guard generation == id else { return }
            guard current(), permitted else {
                cancel("Allow Microphone in System Settings or type your task.")
                return
            }
            let engine = AVAudioEngine()
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            guard speech.isAvailable, format.sampleRate > 0, format.channelCount > 0 else {
                cancel("Check your audio input or type your task.")
                return
            }
            let stream = SFSpeechAudioBufferRecognitionRequest()
            stream.requiresOnDeviceRecognition = true
            stream.shouldReportPartialResults = true
            audio = engine
            request = stream
            recognizer = speech
            input.installTap(onBus: 0, bufferSize: 1024, format: format, block: Self.tap(stream))
            recognition = speech.recognitionTask(with: stream) { [weak self] result, error in
                let text = result?.bestTranscription.formattedString
                let final = result?.isFinal ?? false
                let failed = error != nil
                Task { @MainActor in
                    guard let self, self.generation == id else { return }
                    guard current(), !failed else {
                        self.cancel("Dictation stopped. Your draft is unchanged.")
                        return
                    }
                    if let text { self.transcript = text }
                    if final { self.finish() }
                }
            }
            do { try engine.start() }
            catch { cancel("Couldn’t start the microphone. Type your task instead."); return }
            notice = "Listening on this Mac…"
            try? await Task.sleep(for: .seconds(45))
            if generation == id { cancel("Dictation timed out. Your draft is unchanged.") }
        }
    }

    // The audio tap runs on a real-time audio thread, never the UI actor.
    private nonisolated static func tap(_ request: SFSpeechAudioBufferRecognitionRequest) -> AVAudioNodeTapBlock {
        { buffer, _ in request.append(buffer) }
    }

    func finish() {
        let text = transcript.trimmingCharacters(in: .whitespacesAndNewlines)
        let receive = deliver
        cancel(text.isEmpty ? "No speech detected." : "Review the task before running it.")
        if !text.isEmpty { receive?(text) }
    }

    func cancel(_ reason: String = "") {
        generation = UUID()
        deliver = nil
        worker?.cancel()
        worker = nil
        audio?.stop()
        audio?.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        recognition?.cancel()
        audio = nil
        request = nil
        recognition = nil
        recognizer = nil
        listening = false
        transcript = ""
        notice = reason
    }
}

enum MacQuickCommand {
    // Explicit "click label …" input is bounded to one exact OCR match in a
    // user-chosen window. It never falls through to a paid or remote planner.
    static func clickLabel(_ task: String) -> String? {
        let value = task.trimmingCharacters(in: .whitespacesAndNewlines)
        let prefix = "click label "
        guard value.lowercased().hasPrefix(prefix) else { return nil }
        return String(value.dropFirst(prefix.count)).trimmingCharacters(in: .whitespacesAndNewlines)
    }

    static func needsWindow(_ task: String) -> Bool {
        scrollDirection(task) != nil || clickLabel(task) != nil
    }

    static func scrollDirection(_ task: String) -> Int? {
        let words = task.lowercased().split(whereSeparator: { $0.isWhitespace }).joined(separator: " ")
        switch words {
        case "scroll down", "scroll down.": return 1
        case "scroll up", "scroll up.": return -1
        default: return nil
        }
    }
}
#endif
