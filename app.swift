// App do Mac para o painel: liga o painel.mjs e mostra a tela numa janela própria (WebKit). Compilado por app.mjs.
import Cocoa
import WebKit

let porta = 4545
let endereco = URL(string: "http://127.0.0.1:\(porta)")!

// modo usado pelo app.mjs para desenhar o ícone a partir do logo
if CommandLine.arguments.count == 4, CommandLine.arguments[1] == "--icone" {
  let lado = 1024
  let tela = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: lado, pixelsHigh: lado, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: tela)
  let area = NSRect(x: 100, y: 100, width: 824, height: 824)
  NSBezierPath(roundedRect: area, xRadius: 185, yRadius: 185).addClip()
  NSColor(red: 0.05, green: 0.035, blue: 0.09, alpha: 1).setFill()
  area.fill()
  guard let logo = NSImage(contentsOfFile: CommandLine.arguments[2]) else { exit(1) }
  logo.draw(in: area)
  try! tela.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[3]))
  exit(0)
}

final class Painel: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKDownloadDelegate {
  let raiz = Bundle.main.object(forInfoDictionaryKey: "DMCNRaiz") as! String
  let node = Bundle.main.object(forInfoDictionaryKey: "DMCNNode") as! String
  var janela: NSWindow!
  var web: WKWebView!
  var servidor: Process?

  func applicationDidFinishLaunching(_ n: Notification) {
    web = WKWebView(frame: .zero)
    web.uiDelegate = self
    web.navigationDelegate = self
    janela = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1040, height: 860), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    janela.title = "Painel DMCN"
    janela.contentView = web
    janela.center()
    janela.setFrameAutosaveName("painel")
    janela.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    mostrar("Abrindo o painel…")
    ligar()
  }

  func mostrar(_ texto: String) {
    let limpo = texto.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
    web.loadHTMLString("<meta charset=utf-8><body style='background:#0d0917;color:#f2effa;font:15px system-ui;padding:40px;white-space:pre-wrap'>\(limpo)", baseURL: nil)
  }

  func ligar() {
    // encerra um painel antigo (para enxergar posts novos), nunca outro programa
    let parar = Process()
    parar.executableURL = URL(fileURLWithPath: "/bin/sh")
    parar.arguments = ["-c", "for p in $(/usr/sbin/lsof -ti tcp:\(porta) -sTCP:LISTEN); do ps -p $p -o command= | grep -q painel.mjs && kill $p; done; sleep 0.5"]
    try? parar.run()
    parar.waitUntilExit()

    let registro = "\(raiz)/instagram/painel.log"
    try? FileManager.default.createDirectory(atPath: "\(raiz)/instagram", withIntermediateDirectories: true)
    FileManager.default.createFile(atPath: registro, contents: nil)
    let p = Process()
    p.executableURL = URL(fileURLWithPath: node)
    p.arguments = ["painel.mjs"]
    p.currentDirectoryURL = URL(fileURLWithPath: raiz)
    var ambiente = ProcessInfo.processInfo.environment
    ambiente["SEM_ABRIR"] = "1"
    ambiente["PATH"] = "\((node as NSString).deletingLastPathComponent):/usr/bin:/bin:/usr/sbin:/sbin"
    p.environment = ambiente
    if let saida = FileHandle(forWritingAtPath: registro) { p.standardOutput = saida; p.standardError = saida }
    do { try p.run() } catch { return mostrar("O painel não abriu: \(error.localizedDescription)") }
    servidor = p
    esperar(300)
  }

  // até 60 s: na primeira vez o macOS pede acesso à pasta do projeto
  func esperar(_ tentativas: Int) {
    URLSession.shared.dataTask(with: endereco) { _, resposta, _ in
      DispatchQueue.main.async {
        if resposta != nil { self.web.load(URLRequest(url: endereco)) }
        else if tentativas > 0 && self.servidor?.isRunning == true {
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.esperar(tentativas - 1) }
        } else {
          let log = (try? String(contentsOfFile: "\(self.raiz)/instagram/painel.log", encoding: .utf8)) ?? ""
          self.mostrar("O painel não abriu.\n\n\(log.suffix(1500))")
        }
      }
    }.resume()
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }
  func applicationWillTerminate(_ n: Notification) { servidor?.terminate() }

  @objc func recarregar() { web.load(URLRequest(url: endereco)) }

  // confirm() e alert() da página
  func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
    let aviso = NSAlert()
    aviso.messageText = m
    aviso.addButton(withTitle: "OK")
    aviso.addButton(withTitle: "Cancelar")
    aviso.beginSheetModal(for: janela) { completionHandler($0 == .alertFirstButtonReturn) }
  }
  func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
    let aviso = NSAlert()
    aviso.messageText = m
    aviso.beginSheetModal(for: janela) { _ in completionHandler() }
  }

  // links que abririam outra aba vão para o Safari
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
    if let url = a.request.url, ["http", "https"].contains(url.scheme) {
      NSWorkspace.shared.open([url], withApplicationAt: URL(fileURLWithPath: "/Applications/Safari.app"), configuration: NSWorkspace.OpenConfiguration())
    }
    return nil
  }

  // o .zip vai para Downloads
  func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
    let anexo = (r.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.hasPrefix("attachment") == true
    decisionHandler(anexo ? .download : .allow)
  }
  func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
  var baixado: URL?
  func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename nome: String, completionHandler: @escaping (URL?) -> Void) {
    let pasta = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
    let base = (nome as NSString).deletingPathExtension, tipo = (nome as NSString).pathExtension
    var destino = pasta.appendingPathComponent(nome), n = 1
    while FileManager.default.fileExists(atPath: destino.path) { n += 1; destino = pasta.appendingPathComponent("\(base) \(n).\(tipo)") }
    baixado = destino
    completionHandler(destino)
  }
  func downloadDidFinish(_ d: WKDownload) {
    if let arquivo = baixado { NSWorkspace.shared.activateFileViewerSelecting([arquivo]) }
  }
}

// sem estes menus, Cmd+C, Cmd+V e Cmd+Q não funcionam
func menus(_ painel: Painel) -> NSMenu {
  let barra = NSMenu()
  func menu(_ titulo: String, _ itens: [(String, Selector, String)]) {
    let m = NSMenu(title: titulo)
    for (nome, acao, tecla) in itens {
      let item = m.addItem(withTitle: nome, action: acao, keyEquivalent: tecla)
      if acao == #selector(Painel.recarregar) { item.target = painel }
    }
    let topo = NSMenuItem()
    topo.submenu = m
    barra.addItem(topo)
  }
  menu("Painel DMCN", [("Encerrar Painel DMCN", #selector(NSApplication.terminate(_:)), "q")])
  menu("Editar", [("Desfazer", Selector(("undo:")), "z"), ("Refazer", Selector(("redo:")), "Z"), ("Recortar", #selector(NSText.cut(_:)), "x"),
    ("Copiar", #selector(NSText.copy(_:)), "c"), ("Colar", #selector(NSText.paste(_:)), "v"), ("Selecionar tudo", #selector(NSText.selectAll(_:)), "a")])
  menu("Visualizar", [("Recarregar", #selector(Painel.recarregar), "r")])
  menu("Janela", [("Minimizar", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Fechar", #selector(NSWindow.performClose(_:)), "w")])
  return barra
}

let app = NSApplication.shared
let painel = Painel()
app.delegate = painel
app.setActivationPolicy(.regular)
app.mainMenu = menus(painel)
app.run()
