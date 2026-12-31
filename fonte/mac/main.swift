// Janela nativa do Poker Lab. A página vai dentro do app e nada sai para a internet.
import Cocoa
import WebKit
import UniformTypeIdentifiers

final class Pagina: NSObject, WKURLSchemeHandler {
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        guard let url = t.request.url, url.path == "/" || url.path == "/index.html",
              let f = Bundle.main.url(forResource: "PokerLab", withExtension: "html"), let d = try? Data(contentsOf: f) else { t.didFailWithError(URLError(.fileDoesNotExist)); return }
        t.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/html; charset=utf-8", "Content-Length": "\(d.count)"])!)
        t.didReceive(d); t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
}

// Históricos do PokerStars: o Revisor pede a lista e depois cada arquivo. Só leitura, só .txt e só dentro desta pasta.
final class Historicos: NSObject, WKScriptMessageHandlerWithReply {
    let pasta: URL, limite = 50_000_000
    var todos: [String: URL] = [:]
    init(_ p: URL) { pasta = p }
    func arquivos() -> [String: URL]? {
        var dir: ObjCBool = false
        guard FileManager.default.fileExists(atPath: pasta.path, isDirectory: &dir), dir.boolValue,
              let e = FileManager.default.enumerator(at: pasta, includingPropertiesForKeys: [.isRegularFileKey, .fileSizeKey, .contentModificationDateKey], options: [.skipsHiddenFiles]) else { return nil }
        var r: [String: URL] = [:]
        for case let u as URL in e where u.pathExtension.lowercased() == "txt" {
            guard let v = try? u.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey]), v.isRegularFile == true, (v.fileSize ?? 0) < limite else { continue }
            r[u.pathComponents.suffix(e.level).joined(separator: "/")] = u
        }
        return r
    }
    func responder(_ b: [String: String]) -> Any? {
        // Só lê o que apareceu na última lista: um nome de fora da pasta não encontra nada.
        if b["op"] == "ler" { return b["nome"].flatMap { todos[$0] }.flatMap { try? Data(contentsOf: $0) }?.base64EncodedString() }
        guard let achados = arquivos() else { return nil }
        todos = achados
        return achados.compactMap { nome, u -> [String: Any]? in
            guard let v = try? u.resourceValues(forKeys: [.fileSizeKey, .contentModificationDateKey]), let d = v.contentModificationDate else { return nil }
            return ["nome": nome, "marca": "\(v.fileSize ?? 0)-\(Int(d.timeIntervalSince1970))", "idade": Int(-d.timeIntervalSinceNow)]
        }
    }
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler r: @escaping @MainActor (Any?, String?) -> Void) {
        let b = m.body as? [String: String] ?? [:]
        r(responder(b) ?? NSNull(), nil)
    }
}

final class App: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    var janela: NSWindow!, web: WKWebView!
    let teste = CommandLine.arguments.firstIndex(of: "--teste").map { CommandLine.arguments[$0 + 1] }

    func applicationDidFinishLaunching(_ n: Notification) {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Pagina(), forURLScheme: "pokerlab")
        c.userContentController.add(self, name: "salvar")
        // No modo de teste a pasta pode ser outra, para não depender dos torneios do usuário.
        let outra = teste == nil ? nil : ProcessInfo.processInfo.environment["POKERLAB_HISTORICOS"]
        let pasta = outra.map { URL(fileURLWithPath: $0) } ?? FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/PokerStars/HandHistory")
        c.userContentController.addScriptMessageHandler(Historicos(pasta), contentWorld: .page, name: "historicos")
        if teste != nil { c.websiteDataStore = WKWebsiteDataStore(forIdentifier: UUID(uuidString: "7D0B2C1E-5B1F-4C39-9A53-0C6E9E0A7E57")!) }
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1180, height: 860), configuration: c)
        web.uiDelegate = self; web.navigationDelegate = self
        web.underPageBackgroundColor = NSColor(red: 0.07, green: 0.08, blue: 0.10, alpha: 1)
        janela = NSWindow(contentRect: web.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        janela.title = "Poker Lab"; janela.contentView = web; janela.minSize = NSSize(width: 420, height: 560)
        janela.appearance = NSAppearance(named: .darkAqua); janela.isReleasedWhenClosed = false
        janela.center(); janela.setFrameAutosaveName("principal")
        menus()
        web.load(URLRequest(url: URL(string: "pokerlab://app/")!))
        if teste == nil { janela.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }

    func menus() {
        let barra = NSMenu()
        func menu(_ t: String, _ itens: [(String, Selector?, String)]) {
            let i = NSMenuItem(), m = NSMenu(title: t)
            for (n, s, k) in itens { m.addItem(n == "-" ? .separator() : NSMenuItem(title: n, action: s, keyEquivalent: k)) }
            i.submenu = m; barra.addItem(i)
        }
        menu("Poker Lab", [("Sobre o Poker Lab", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), ("-", nil, ""), ("Ocultar Poker Lab", #selector(NSApplication.hide(_:)), "h"), ("Encerrar Poker Lab", #selector(NSApplication.terminate(_:)), "q")])
        menu("Editar", [("Desfazer", Selector(("undo:")), "z"), ("Refazer", Selector(("redo:")), "Z"), ("-", nil, ""), ("Recortar", #selector(NSText.cut(_:)), "x"), ("Copiar", #selector(NSText.copy(_:)), "c"), ("Colar", #selector(NSText.paste(_:)), "v"), ("Selecionar tudo", #selector(NSText.selectAll(_:)), "a")])
        menu("Janela", [("Minimizar", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Tela cheia", #selector(NSWindow.toggleFullScreen(_:)), "f"), ("Fechar", #selector(NSWindow.performClose(_:)), "w")])
        NSApp.mainMenu = barra
    }

    // Só a própria página abre dentro da janela.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping @MainActor (WKNavigationActionPolicy) -> Void) { d(["pokerlab", "blob", "about"].contains(a.request.url?.scheme ?? "") ? .allow : .cancel) }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let b = m.body as? [String: String], let nome = b["name"], let texto = b["text"] else { return }
        let p = NSSavePanel(); p.nameFieldStringValue = nome; p.allowedContentTypes = [.json]
        p.beginSheetModal(for: janela) { r in
            guard r == .OK, let u = p.url else { return }
            do { try texto.write(to: u, atomically: true, encoding: .utf8) } catch { NSAlert(error: error).runModal() }
        }
    }
    func webView(_ w: WKWebView, runOpenPanelWith q: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping @MainActor ([URL]?) -> Void) {
        let p = NSOpenPanel(); p.allowsMultipleSelection = q.allowsMultipleSelection; p.canChooseDirectories = false
        p.beginSheetModal(for: janela) { h($0 == .OK ? p.urls : nil) }
    }
    func caixa(_ t: String, _ botoes: [String]) -> Bool { let a = NSAlert(); a.messageText = t; botoes.forEach { a.addButton(withTitle: $0) }; return a.runModal() == .alertFirstButtonReturn }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping @MainActor () -> Void) { _ = caixa(m, ["OK"]); h() }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping @MainActor (Bool) -> Void) { h(caixa(m, ["Continuar", "Cancelar"])) }

    // --teste "<js>" roda sem mostrar janela, com armazenamento separado do usuário.
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        guard let js = teste else { return }
        web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
            switch r { case .success(let v): print(v); case .failure(let e): print("ERRO", e) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { fflush(stdout); exit(0) }
        }
    }
}
let app = NSApplication.shared, delegado = App()
app.delegate = delegado
app.setActivationPolicy(CommandLine.arguments.contains("--teste") ? .prohibited : .regular)
app.run()
