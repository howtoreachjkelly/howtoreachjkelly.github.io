import SwiftUI

@main
struct WordCountApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        Window("Word Count", id: "main") {
            ContentView()
        }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}

struct ContentView: View {
    @State private var text = ""

    private var wordCount: Int {
        text.split(whereSeparator: { $0.isWhitespace || $0.isNewline }).count
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            TextEditor(text: $text)
                .font(.body)
                .border(Color.secondary.opacity(0.4))
            Text("Words: \(wordCount)")
                .font(.title2.monospacedDigit())
        }
        .padding()
        .frame(minWidth: 400, minHeight: 300)
    }
}
