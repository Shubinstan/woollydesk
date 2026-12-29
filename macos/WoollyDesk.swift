import Cocoa
import WebKit
import UniformTypeIdentifiers

// MARK: - Custom woolly:// URL Scheme Handler (eliminates file:// CORS & ES module limits in WKWebView)

final class WoollySchemeHandler: NSObject, WKURLSchemeHandler {
    private let rootDir: URL

    init(rootDir: URL) {
        self.rootDir = rootDir
        super.init()
    }

    private func mimeType(for ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "application/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "webp": return "image/webp"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "m4a": return "audio/mp4"
        case "txt": return "text/plain; charset=utf-8"
        default: return "application/octet-stream"
        }
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let reqURL = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }
        var relPath = reqURL.path
        if relPath.hasPrefix("/") { relPath.removeFirst() }
        if relPath.isEmpty { relPath = "index.html" }

        let fileURL = rootDir.appendingPathComponent(relPath).standardizedFileURL
        guard fileURL.path.hasPrefix(rootDir.standardizedFileURL.path),
              let data = try? Data(contentsOf: fileURL) else {
            let resp = HTTPURLResponse(
                url: reqURL,
                statusCode: 404,
                httpVersion: "HTTP/1.1",
                headerFields: ["Access-Control-Allow-Origin": "*"]
            )!
            urlSchemeTask.didReceive(resp)
            urlSchemeTask.didFinish()
            return
        }

        let headers: [String: String] = [
            "Content-Type": mimeType(for: fileURL.pathExtension),
            "Content-Length": "\(data.count)",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "public, max-age=3600"
        ]
        let response = HTTPURLResponse(
            url: reqURL,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        )!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}

// MARK: - Borderless Desktop Window (never steals focus from active apps unless typing)

final class DesktopLayerWindow: NSWindow {
    var allowKeyFocus: Bool = false
    override var canBecomeKey: Bool { allowKeyFocus }
    override var canBecomeMain: Bool { false }
}

// MARK: - Desktop Folder Farm Color Manager (~/Desktop via NSWorkspace.shared.setIcon)

final class FolderColorManager {
    private let supportDir: URL
    private let distAssetsDir: URL
    private var managedPaths: Set<String> = []
    private var lastAppliedSignature: String = ""

    private var manifestURL: URL {
        supportDir.appendingPathComponent("managed_folders.json")
    }

    init(supportDir: URL, distAssetsDir: URL) {
        self.supportDir = supportDir
        self.distAssetsDir = distAssetsDir
        if let data = try? Data(contentsOf: manifestURL),
           let arr = try? JSONDecoder().decode([String].self, from: data) {
            managedPaths = Set(arr)
        }
    }

    private func saveManifest() {
        if let data = try? JSONEncoder().encode(Array(managedPaths)) {
            try? data.write(to: manifestURL, options: .atomic)
        }
    }

    func syncFolders(enabled: Bool, mode: String, season: String, singleIndex: Int) {
        let sig = "\(enabled)_\(mode)_\(season)_\(singleIndex)"
        if sig == lastAppliedSignature { return }
        lastAppliedSignature = sig

        guard enabled else {
            restoreAll()
            return
        }

        guard let desktopURL = FileManager.default.urls(for: .desktopDirectory, in: .userDomainMask).first,
              let items = try? FileManager.default.contentsOfDirectory(
                at: desktopURL,
                includingPropertiesForKeys: [.isDirectoryKey, .isPackageKey],
                options: [.skipsHiddenFiles]
              ) else { return }

        let mixedOrder = [0, 4, 6, 2, 8, 5, 1, 7, 3, 9, 10]
        var idx = 0

        for url in items.sorted(by: { $0.lastPathComponent < $1.lastPathComponent }) {
            guard let vals = try? url.resourceValues(forKeys: [.isDirectoryKey, .isPackageKey]),
                  vals.isDirectory == true,
                  vals.isPackage != true else { continue }

            let customIconFile = url.appendingPathComponent("Icon\r")
            let hadCustomIcon = FileManager.default.fileExists(atPath: customIconFile.path)
            if hadCustomIcon && !managedPaths.contains(url.path) {
                // Respect user's own custom folder icon
                continue
            }

            let assetName: String
            if mode == "season" {
                assetName = "folder_\(season)_\(idx % 2).webp"
            } else if mode == "mixed" {
                assetName = "folder_c\(mixedOrder[idx % mixedOrder.count]).webp"
            } else {
                let clamped = max(0, min(10, singleIndex))
                assetName = "folder_c\(clamped).webp"
            }

            let imgURL = distAssetsDir.appendingPathComponent(assetName)
            if let img = NSImage(contentsOf: imgURL) {
                NSWorkspace.shared.setIcon(img, forFile: url.path, options: [])
                managedPaths.insert(url.path)
            }
            idx += 1
        }
        saveManifest()
    }

    func restoreAll() {
        guard !managedPaths.isEmpty else { return }
        for path in managedPaths {
            if FileManager.default.fileExists(atPath: path) {
                NSWorkspace.shared.setIcon(nil, forFile: path, options: [])
            }
        }
        managedPaths.removeAll()
        saveManifest()
    }
}

// MARK: - Main Application Controller

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler {
    private var statusItem: NSStatusItem!
    private var pauseMenuItem: NSMenuItem!
    private var aboveIconsMenuItem: NSMenuItem!

    private var wallpaperWindows: [DesktopLayerWindow] = []
    private var wallpaperWebViews: [WKWebView] = []

    private var overlayWindow: DesktopLayerWindow?
    private var overlayWebView: WKWebView?

    private var starsWindow: DesktopLayerWindow?
    private var starsWebView: WKWebView?

    private var shopWindow: NSWindow?
    private var shopWebView: WKWebView?

    private var settingsWindow: NSWindow?
    private var settingsWebView: WKWebView?

    private var schemeHandler: WoollySchemeHandler!
    private var folderManager: FolderColorManager!

    private var globalMouseMonitor: Any?
    private var localMouseMonitor: Any?
    private var lastMouseForwardTime: TimeInterval = 0

    private var isPaused: Bool = false
    private var isSystemAsleep: Bool = false
    private var sheepAboveIcons: Bool = true

    private lazy var supportDir: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        let dir = base.appendingPathComponent("SheepFarm", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }()

    private var saveFileURL: URL {
        supportDir.appendingPathComponent("farm_state.json")
    }

    private lazy var distDir: URL = {
        if let res = Bundle.main.resourceURL?.appendingPathComponent("dist"),
           FileManager.default.fileExists(atPath: res.appendingPathComponent("index.html").path) {
            return res
        }
        let cwd = URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("dist")
        return cwd
    }()

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        schemeHandler = WoollySchemeHandler(rootDir: distDir)
        folderManager = FolderColorManager(
            supportDir: supportDir,
            distAssetsDir: distDir.appendingPathComponent("assets")
        )

        setupMenuBarItem()
        rebuildDesktopWindows()
        setupMouseForwarding()
        setupSleepAndScreenNotifications()
    }

    func applicationWillTerminate(_ notification: Notification) {
        if let g = globalMouseMonitor { NSEvent.removeMonitor(g) }
        if let l = localMouseMonitor { NSEvent.removeMonitor(l) }
    }

    // MARK: WebView Factory

    private func makeWebView(query: String, transparent: Bool) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(schemeHandler, forURLScheme: "woolly")
        config.userContentController.add(self, name: "woollyNative")

        if let savedJSON = try? String(contentsOf: saveFileURL, encoding: .utf8) {
            let script = WKUserScript(
                source: "window.__WOOLLY_INITIAL_STATE__ = \(savedJSON);",
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            )
            config.userContentController.addUserScript(script)
        }

        let wv = WKWebView(frame: .zero, configuration: config)
        if transparent {
            wv.setValue(false, forKey: "drawsBackground")
        }
        if let url = URL(string: "woolly://app/index.html\(query)") {
            wv.load(URLRequest(url: url))
        }
        return wv
    }

    // MARK: Desktop Wallpaper & Interactive Overlay Windows

    private func rebuildDesktopWindows() {
        wallpaperWindows.forEach { $0.close() }
        wallpaperWindows.removeAll()
        wallpaperWebViews.removeAll()
        overlayWindow?.close()
        overlayWindow = nil
        overlayWebView = nil

        let screens = NSScreen.screens
        guard let mainScreen = screens.first else { return }

        let desktopLevel = Int(CGWindowLevelForKey(.desktopWindow))
        let aboveIconsLevel = Int(CGWindowLevelForKey(.desktopIconWindow)) + 1

        // 1. Background Meadow Wallpaper Window on EVERY display (sits BELOW Finder desktop icons)
        for scr in screens {
            let win = DesktopLayerWindow(
                contentRect: scr.frame,
                styleMask: [.borderless],
                backing: .buffered,
                defer: false
            )
            win.level = NSWindow.Level(rawValue: desktopLevel)
            win.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
            win.isOpaque = true
            win.hasShadow = false
            win.ignoresMouseEvents = true
            win.isReleasedWhenClosed = false

            let wv = makeWebView(query: "?role=wallpaper", transparent: false)
            win.contentView = wv
            win.orderFront(nil)

            wallpaperWindows.append(win)
            wallpaperWebViews.append(wv)
        }

        // 2. Transparent Interactive Sheep & Village Overlay on Main Display (ABOVE desktop icons, BELOW all app windows)
        let ovWin = DesktopLayerWindow(
            contentRect: mainScreen.frame,
            styleMask: [.borderless],
            backing: .buffered,
            defer: false
        )
        ovWin.level = NSWindow.Level(rawValue: sheepAboveIcons ? aboveIconsLevel : desktopLevel + 1)
        ovWin.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        ovWin.isOpaque = false
        ovWin.backgroundColor = .clear
        ovWin.hasShadow = false
        ovWin.ignoresMouseEvents = true
        ovWin.isReleasedWhenClosed = false

        let ovWeb = makeWebView(query: "?role=overlay", transparent: true)
        ovWin.contentView = ovWeb
        ovWin.orderFront(nil)

        overlayWindow = ovWin
        overlayWebView = ovWeb
    }

    // MARK: Global Mouse Forwarding -> Selective Hitbox Click-Through

    private func setupMouseForwarding() {
        let handler: () -> Void = { [weak self] in
            self?.forwardCursorToOverlay()
        }
        globalMouseMonitor = NSEvent.addGlobalMonitorForEvents(
            matching: [.mouseMoved, .leftMouseDragged]
        ) { _ in handler() }
        localMouseMonitor = NSEvent.addLocalMonitorForEvents(
            matching: [.mouseMoved, .leftMouseDragged]
        ) { ev in
            handler()
            return ev
        }
    }

    private func forwardCursorToOverlay() {
        guard !isPaused, !isSystemAsleep, sheepAboveIcons,
              let win = overlayWindow, let wv = overlayWebView else { return }

        let now = ProcessInfo.processInfo.systemUptime
        if now - lastMouseForwardTime < 0.032 { return } // ~30 Hz smooth throttle
        lastMouseForwardTime = now

        let mouseLoc = NSEvent.mouseLocation
        let frame = win.frame
        guard frame.contains(mouseLoc) else {
            if !win.ignoresMouseEvents { win.ignoresMouseEvents = true }
            return
        }

        let clientX = mouseLoc.x - frame.minX
        let clientY = frame.maxY - mouseLoc.y

        let js = "window.dispatchEvent(new PointerEvent('pointermove', { clientX: \(Int(clientX)), clientY: \(Int(clientY)), bubbles: true }));"
        wv.evaluateJavaScript(js, completionHandler: nil)
    }

    // MARK: Hanging Stars Window (when set to "Over all windows")

    private func syncHangingStarsWindow(enabled: Bool, layer: String) {
        let showTop = enabled && layer == "over" && !isPaused && !isSystemAsleep
        if showTop {
            if starsWindow == nil, let scr = NSScreen.screens.first {
                let topRect = NSRect(
                    x: scr.frame.minX,
                    y: scr.frame.maxY - 170,
                    width: scr.frame.width,
                    height: 170
                )
                let sWin = DesktopLayerWindow(
                    contentRect: topRect,
                    styleMask: [.borderless],
                    backing: .buffered,
                    defer: false
                )
                sWin.level = .floating
                sWin.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
                sWin.isOpaque = false
                sWin.backgroundColor = .clear
                sWin.hasShadow = false
                sWin.ignoresMouseEvents = true
                sWin.isReleasedWhenClosed = false

                let sWv = makeWebView(query: "?panel=stars", transparent: true)
                sWin.contentView = sWv
                sWin.orderFront(nil)
                starsWindow = sWin
                starsWebView = sWv
            }
        } else {
            starsWindow?.close()
            starsWindow = nil
            starsWebView = nil
        }
    }

    // MARK: Floating Native Shop & Settings Windows

    private func openShopPanel(tab: String = "farm") {
        NSApp.activate(ignoringOtherApps: true)
        if let win = shopWindow {
            sendCommandToAll(type: "OPEN_SHOP", payload: tab)
            win.makeKeyAndOrderFront(nil)
            return
        }
        let win = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 700, height: 560),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        win.title = "WoollyDesk"
        win.minSize = NSSize(width: 560, height: 460)
        win.isReleasedWhenClosed = false
        win.center()
        let wv = makeWebView(query: "?panel=shop&tab=\(tab)", transparent: false)
        win.contentView = wv
        win.makeKeyAndOrderFront(nil)
        shopWindow = win
        shopWebView = wv
    }

    private func openSettingsPanel() {
        NSApp.activate(ignoringOtherApps: true)
        if let win = settingsWindow {
            win.makeKeyAndOrderFront(nil)
            return
        }
        let win = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 500, height: 650),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        win.title = "WoollyDesk — Settings"
        win.minSize = NSSize(width: 440, height: 500)
        win.isReleasedWhenClosed = false
        win.center()
        let wv = makeWebView(query: "?panel=settings", transparent: false)
        win.contentView = wv
        win.makeKeyAndOrderFront(nil)
        settingsWindow = win
        settingsWebView = wv
    }

    // MARK: Menu Bar Cloud-and-Sun Icon & Menu

    private func drawCloudSunMenuIcon() -> NSImage {
        let img = NSImage(size: NSSize(width: 22, height: 18), flipped: true) { _ in
            let ink = NSColor(calibratedRed: 0.227, green: 0.184, blue: 0.165, alpha: 1.0)
            let sunFill = NSColor(calibratedRed: 0.965, green: 0.812, blue: 0.416, alpha: 1.0)
            let cloudFill = NSColor(calibratedRed: 0.984, green: 0.973, blue: 0.945, alpha: 1.0)

            let sun = NSBezierPath(ovalIn: NSRect(x: 3.2, y: 2.2, width: 7.2, height: 7.2))
            sunFill.setFill()
            sun.fill()
            ink.setStroke()
            sun.lineWidth = 1.35
            sun.stroke()

            let cloud = NSBezierPath()
            cloud.move(to: NSPoint(x: 5.5, y: 15.2))
            cloud.line(to: NSPoint(x: 17.2, y: 15.2))
            cloud.curve(to: NSPoint(x: 17.5, y: 9.2),
                        controlPoint1: NSPoint(x: 20.2, y: 15.2),
                        controlPoint2: NSPoint(x: 20.2, y: 9.2))
            cloud.curve(to: NSPoint(x: 8.2, y: 9.8),
                        controlPoint1: NSPoint(x: 16.5, y: 5.0),
                        controlPoint2: NSPoint(x: 9.5, y: 5.4))
            cloud.curve(to: NSPoint(x: 5.5, y: 15.2),
                        controlPoint1: NSPoint(x: 3.2, y: 9.8),
                        controlPoint2: NSPoint(x: 3.2, y: 15.2))
            cloud.close()
            cloudFill.setFill()
            cloud.fill()
            ink.setStroke()
            cloud.lineWidth = 1.35
            cloud.stroke()
            return true
        }
        img.isTemplate = false
        return img
    }

    private func setupMenuBarItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let btn = statusItem.button {
            btn.image = drawCloudSunMenuIcon()
            btn.toolTip = "WoollyDesk"
        }

        let menu = NSMenu()

        pauseMenuItem = NSMenuItem(title: "Pause Farm (0% CPU)", action: #selector(onTogglePause), keyEquivalent: "p")
        pauseMenuItem.target = self
        menu.addItem(pauseMenuItem)
        menu.addItem(.separator())

        let farmItem = NSMenuItem(title: "Farm & Flock", action: #selector(onOpenFarm), keyEquivalent: "")
        farmItem.target = self
        menu.addItem(farmItem)

        let shopItem = NSMenuItem(title: "Shop & Village", action: #selector(onOpenShop), keyEquivalent: "")
        shopItem.target = self
        menu.addItem(shopItem)

        let tradeItem = NSMenuItem(title: "Trade Wool", action: #selector(onOpenTrade), keyEquivalent: "")
        tradeItem.target = self
        menu.addItem(tradeItem)

        let buildItem = NSMenuItem(title: "Build Fences & Paths", action: #selector(onOpenBuild), keyEquivalent: "")
        buildItem.target = self
        menu.addItem(buildItem)

        let holidayItem = NSMenuItem(title: "Holiday Decor", action: #selector(onOpenHoliday), keyEquivalent: "")
        holidayItem.target = self
        menu.addItem(holidayItem)

        menu.addItem(.separator())

        aboveIconsMenuItem = NSMenuItem(title: "Sheep above desktop icons", action: #selector(onToggleAboveIcons), keyEquivalent: "")
        aboveIconsMenuItem.target = self
        aboveIconsMenuItem.state = .on
        menu.addItem(aboveIconsMenuItem)

        let guideItem = NSMenuItem(title: "Farmer's Guide", action: #selector(onOpenGuide), keyEquivalent: "")
        guideItem.target = self
        menu.addItem(guideItem)

        let setItem = NSMenuItem(title: "Settings…", action: #selector(onOpenSettings), keyEquivalent: ",")
        setItem.target = self
        menu.addItem(setItem)

        menu.addItem(.separator())

        let quitItem = NSMenuItem(title: "Quit WoollyDesk", action: #selector(onQuit), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        statusItem.menu = menu
    }

    @objc private func onTogglePause() { sendCommandToAll(type: "TOGGLE_PAUSE", payload: nil) }
    @objc private func onOpenFarm() { openShopPanel(tab: "farm") }
    @objc private func onOpenShop() { openShopPanel(tab: "buildings") }
    @objc private func onOpenTrade() { openShopPanel(tab: "trade") }
    @objc private func onOpenBuild() { openShopPanel(tab: "landscape") }
    @objc private func onOpenHoliday() { openShopPanel(tab: "holiday") }
    @objc private func onOpenGuide() { openShopPanel(tab: "guide") }
    @objc private func onOpenSettings() { openSettingsPanel() }

    @objc private func onToggleAboveIcons() {
        sheepAboveIcons.toggle()
        aboveIconsMenuItem.state = sheepAboveIcons ? .on : .off
        sendCommandToAll(type: "UPDATE_SETTINGS", payload: ["sheepAboveIcons": sheepAboveIcons])
    }

    @objc private func onQuit() {
        NSApp.terminate(nil)
    }

    // MARK: Power, Sleep, Lock & Multi-Monitor Notifications (0% CPU when asleep/locked)

    private func setupSleepAndScreenNotifications() {
        let ws = NSWorkspace.shared.notificationCenter
        ws.addObserver(forName: NSWorkspace.willSleepNotification, object: nil, queue: .main) { [weak self] _ in
            self?.setSystemSleep(true)
        }
        ws.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.setSystemSleep(false)
        }
        ws.addObserver(forName: NSWorkspace.screensDidSleepNotification, object: nil, queue: .main) { [weak self] _ in
            self?.setSystemSleep(true)
        }
        ws.addObserver(forName: NSWorkspace.screensDidWakeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.setSystemSleep(false)
        }
        DistributedNotificationCenter.default().addObserver(
            forName: NSNotification.Name("com.apple.screenIsLocked"),
            object: nil,
            queue: .main
        ) { [weak self] _ in self?.setSystemSleep(true) }
        DistributedNotificationCenter.default().addObserver(
            forName: NSNotification.Name("com.apple.screenIsUnlocked"),
            object: nil,
            queue: .main
        ) { [weak self] _ in self?.setSystemSleep(false) }

        NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            self?.rebuildDesktopWindows()
        }
    }

    private func setSystemSleep(_ asleep: Bool) {
        isSystemAsleep = asleep
        if asleep {
            overlayWindow?.orderOut(nil)
            wallpaperWindows.forEach { $0.orderOut(nil) }
            starsWindow?.orderOut(nil)
        } else if !isPaused {
            wallpaperWindows.forEach { $0.orderFront(nil) }
            overlayWindow?.orderFront(nil)
            starsWindow?.orderFront(nil)
        }
    }

    // MARK: WKScriptMessageHandler Bridge

    private func allWebViews() -> [WKWebView] {
        var list = wallpaperWebViews
        if let ov = overlayWebView { list.append(ov) }
        if let st = starsWebView { list.append(st) }
        if let sh = shopWebView { list.append(sh) }
        if let se = settingsWebView { list.append(se) }
        return list
    }

    private func sendCommandToAll(type: String, payload: Any?) {
        var dict: [String: Any] = ["type": type]
        if let p = payload { dict["payload"] = p }
        guard let data = try? JSONSerialization.data(withJSONObject: dict),
              let json = String(data: data, encoding: .utf8) else { return }
        let js = "window.__onWoollyNativeCommand__ && window.__onWoollyNativeCommand__(\(json));"
        for wv in allWebViews() {
            wv.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        switch action {
        case "setIgnoreMouse":
            let ignore = body["ignore"] as? Bool ?? true
            let needsKey = body["needsKey"] as? Bool ?? false
            if message.webView === starsWebView {
                starsWindow?.ignoresMouseEvents = ignore
            } else if let ov = overlayWindow {
                ov.allowKeyFocus = needsKey
                if ov.ignoresMouseEvents != ignore {
                    ov.ignoresMouseEvents = ignore
                }
            }

        case "saveState":
            if let json = body["json"] as? String {
                try? json.write(to: saveFileURL, atomically: true, encoding: .utf8)
                // Sync state to sibling windows
                let js = "window.__onWoollyNativeCommand__ && window.__onWoollyNativeCommand__({ type: 'STATE_SYNC', payload: \(json) });"
                for wv in allWebViews() where wv !== message.webView {
                    wv.evaluateJavaScript(js, completionHandler: nil)
                }
            }

        case "openPanel":
            let kind = body["kind"] as? String ?? "shop"
            let tab = body["tab"] as? String ?? "farm"
            if kind == "settings" {
                openSettingsPanel()
            } else {
                openShopPanel(tab: tab)
            }

        case "command":
            if let cmdType = body["type"] as? String {
                sendCommandToAll(type: cmdType, payload: body["payload"])
            }

        case "syncEnvironment":
            let paused = body["paused"] as? Bool ?? false
            let season = body["season"] as? String ?? "summer"
            if paused != isPaused {
                isPaused = paused
                pauseMenuItem.title = paused ? "Resume WoollyDesk" : "Pause Farm (0% CPU)"
                if paused {
                    overlayWindow?.orderOut(nil)
                    wallpaperWindows.forEach { $0.orderOut(nil) }
                } else {
                    wallpaperWindows.forEach { $0.orderFront(nil) }
                    overlayWindow?.orderFront(nil)
                }
            }

            if let settings = body["settings"] as? [String: Any] {
                let above = settings["sheepAboveIcons"] as? Bool ?? true
                if above != sheepAboveIcons {
                    sheepAboveIcons = above
                    aboveIconsMenuItem.state = above ? .on : .off
                    let desktopLevel = Int(CGWindowLevelForKey(.desktopWindow))
                    let aboveIconsLevel = Int(CGWindowLevelForKey(.desktopIconWindow)) + 1
                    overlayWindow?.level = NSWindow.Level(rawValue: above ? aboveIconsLevel : desktopLevel + 1)
                    if !above { overlayWindow?.ignoresMouseEvents = true }
                }

                let starsEnabled = settings["hangingStarsEnabled"] as? Bool ?? false
                let starsLayer = settings["starsHangLayer"] as? String ?? "over"
                syncHangingStarsWindow(enabled: starsEnabled, layer: starsLayer)

                let foldersEnabled = settings["farmFoldersEnabled"] as? Bool ?? false
                let folderMode = settings["folderColorMode"] as? String ?? "season"
                let singleIdx = settings["folderSingleColorIndex"] as? Int ?? 0
                folderManager.syncFolders(
                    enabled: foldersEnabled,
                    mode: folderMode,
                    season: season,
                    singleIndex: singleIdx
                )
            }

        case "quit":
            NSApp.terminate(nil)

        default:
            break
        }
    }
}

// MARK: - Entry Point

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
