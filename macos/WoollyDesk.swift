import Cocoa
import WebKit

// MARK: - Custom woolly:// URL Scheme Handler (zero open network ports, zero file:// CORS overhead)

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

// MARK: - Pure Native AppKit Meadow Wallpaper View (0 WebView processes, 0% CPU/GPU, ~4 MB RAM)

final class MeadowBackgroundView: NSView {
    private let assetsDir: URL
    private var currentSeason: String = "summer"
    private var isNight: Bool = false
    private var cachedDayImage: NSImage?
    private var cachedNightImage: NSImage?
    private var loadedKey: String = ""

    init(frame frameRect: NSRect, assetsDir: URL) {
        self.assetsDir = assetsDir
        super.init(frame: frameRect)
        self.wantsLayer = true
        reloadImagesIfNeeded()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    func updateAppearance(season: String, isNight: Bool) {
        if self.currentSeason == season && self.isNight == isNight && !loadedKey.isEmpty {
            return
        }
        self.currentSeason = season
        self.isNight = isNight
        reloadImagesIfNeeded()
        self.needsDisplay = true
    }

    private func reloadImagesIfNeeded() {
        let key = currentSeason
        if key != loadedKey {
            loadedKey = key
            let dayFile = "ground_\(currentSeason).webp"
            cachedDayImage = NSImage(contentsOf: assetsDir.appendingPathComponent(dayFile))
        }
    }

    private func drawAspectFill(_ img: NSImage, in rect: NSRect, fraction: CGFloat = 1.0) {
        let sz = img.size
        guard sz.width > 0 && sz.height > 0 else { return }
        let scale = max(rect.width / sz.width, rect.height / sz.height)
        let dw = sz.width * scale
        let dh = sz.height * scale
        let target = NSRect(
            x: rect.midX - dw / 2,
            y: rect.midY - dh / 2,
            width: dw,
            height: dh
        )
        img.draw(in: target, from: .zero, operation: .sourceOver, fraction: fraction)
    }

    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        let b = self.bounds

        if let dayImg = cachedDayImage {
            drawAspectFill(dayImg, in: b)
        } else {
            NSColor(calibratedRed: 0.827, green: 0.831, blue: 0.663, alpha: 1.0).setFill()
            b.fill()
        }

        if isNight {
            NSColor(calibratedRed: 0.133, green: 0.165, blue: 0.298, alpha: 0.48).setFill()
            b.fill(using: .sourceOver)
        }
    }
}

// MARK: - Borderless Desktop Window (never steals focus from active apps unless editing sheep name)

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
        lastAppliedSignature = ""
        saveManifest()
    }
}

// MARK: - Main Application Controller (Ultra-Light M1 Architecture)

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, NSWindowDelegate {
    private var statusItem: NSStatusItem!
    private var pauseMenuItem: NSMenuItem!
    private var aboveIconsMenuItem: NSMenuItem!

    // Background wallpaper layer (main screen uses slow-cadence WebView BELOW Finder desktop icons so
    // NO tree, fence, pond, or cottage EVER covers a desktop icon; extra screens use 0% CPU native MeadowBackgroundView!)
    private var wallpaperWindows: [DesktopLayerWindow] = []
    private var wallpaperWebView: WKWebView?
    private var wallpaperViews: [MeadowBackgroundView] = []

    // Single lightweight interactive WebKit overlay
    private var overlayWindow: DesktopLayerWindow?
    private var overlayWebView: WKWebView?

    private var starsWindow: DesktopLayerWindow?
    private var starsWebView: WKWebView?

    // On-demand panels (destroyed & freed from RAM immediately when closed!)
    private var shopWindow: NSWindow?
    private var shopWebView: WKWebView?
    private var settingsWindow: NSWindow?
    private var settingsWebView: WKWebView?

    private var schemeHandler: WoollySchemeHandler!
    private var folderManager: FolderColorManager!

    private var globalMouseMonitor: Any?
    private var globalClickMonitor: Any?
    private var localMouseMonitor: Any?
    private var occlusionTimer: Timer?

    // Native ARM64 CGRect hitbox cache (eliminates JS polling on trackpad mouse move!)
    private var nativeHitboxes: [CGRect] = []
    private var forceInteractiveAll: Bool = false
    private var hitboxNeedsKeyFocus: Bool = false

    private var isPaused: Bool = false
    private var isSystemAsleep: Bool = false
    private var isDesktopOccluded: Bool = false
    private var sheepAboveIcons: Bool = true
    private var currentSeason: String = "summer"
    private var currentIsNight: Bool = false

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
        return URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("dist")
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
        setupZeroOverheadMouseHitTesting()
        setupOcclusionAndPowerMonitors()
    }

    func applicationWillTerminate(_ notification: Notification) {
        if let g = globalMouseMonitor { NSEvent.removeMonitor(g) }
        if let gc = globalClickMonitor { NSEvent.removeMonitor(gc) }
        if let l = localMouseMonitor { NSEvent.removeMonitor(l) }
        occlusionTimer?.invalidate()
    }

    // Close Shop / Settings automatically when clicking outside the window (just like clicking X!)
    func windowDidResignKey(_ notification: Notification) {
        guard let resignedWin = notification.object as? NSWindow else { return }
        if resignedWin === shopWindow || resignedWin === settingsWindow {
            resignedWin.close()
        }
    }

    // Release Shop & Settings WebViews completely from RAM upon closing window
    func windowWillClose(_ notification: Notification) {
        guard let closedWin = notification.object as? NSWindow else { return }
        if closedWin === shopWindow {
            shopWebView?.configuration.userContentController.removeScriptMessageHandler(forName: "woollyNative")
            shopWebView = nil
            shopWindow = nil
        } else if closedWin === settingsWindow {
            settingsWebView?.configuration.userContentController.removeScriptMessageHandler(forName: "woollyNative")
            settingsWebView = nil
            settingsWindow = nil
        }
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
        wallpaperViews.removeAll()
        wallpaperWebView?.configuration.userContentController.removeScriptMessageHandler(forName: "woollyNative")
        wallpaperWebView = nil

        overlayWindow?.close()
        overlayWebView?.configuration.userContentController.removeScriptMessageHandler(forName: "woollyNative")
        overlayWindow = nil
        overlayWebView = nil

        let screens = NSScreen.screens
        guard let mainScreen = screens.first else { return }

        let desktopLevel = Int(CGWindowLevelForKey(.desktopWindow))
        let belowIconsLevel = Int(CGWindowLevelForKey(.desktopIconWindow)) - 1
        let aboveIconsLevel = Int(CGWindowLevelForKey(.desktopIconWindow)) + 1
        let assetsURL = distDir.appendingPathComponent("assets")

        // 1. Wallpaper layer BELOW Finder desktop icons on EVERY display:
        //    Main display renders world (ground, pond, paths, trees, fences, cottages) BELOW Finder icons
        //    so 100% of desktop folders, files, and labels ALWAYS remain crisp on top!
        for (index, scr) in screens.enumerated() {
            let win = DesktopLayerWindow(
                contentRect: scr.frame,
                styleMask: [.borderless],
                backing: .buffered,
                defer: false
            )
            win.level = NSWindow.Level(rawValue: index == 0 ? belowIconsLevel : desktopLevel)
            win.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
            win.isOpaque = true
            win.hasShadow = false
            win.ignoresMouseEvents = true
            win.isReleasedWhenClosed = false

            if index == 0 {
                let wpWv = makeWebView(query: "?role=wallpaper", transparent: false)
                win.contentView = wpWv
                wallpaperWebView = wpWv
            } else {
                let bgView = MeadowBackgroundView(
                    frame: NSRect(origin: .zero, size: scr.frame.size),
                    assetsDir: assetsURL
                )
                bgView.updateAppearance(season: currentSeason, isNight: currentIsNight)
                win.contentView = bgView
                wallpaperViews.append(bgView)
            }
            win.orderFront(nil)
            wallpaperWindows.append(win)
        }

        // 2. Single Transparent Interactive Sheep Overlay on Main Display
        let ovWin = DesktopLayerWindow(
            contentRect: mainScreen.frame,
            styleMask: [.borderless],
            backing: .buffered,
            defer: false
        )
        ovWin.level = NSWindow.Level(rawValue: sheepAboveIcons ? aboveIconsLevel : belowIconsLevel)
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

    // MARK: Zero-JS Native CGRect Mouse Hit-Testing

    private func setupZeroOverheadMouseHitTesting() {
        let checkMouse: () -> Void = { [weak self] in
            self?.evaluateNativeMouseHitbox()
        }
        globalMouseMonitor = NSEvent.addGlobalMonitorForEvents(
            matching: [.mouseMoved, .leftMouseDragged]
        ) { _ in checkMouse() }

        // Clicking anywhere outside WoollyDesk (Finder desktop, icons, other apps, empty grass)
        // immediately closes open Shop / Settings windows, SheepCard, and Home/Tools drawers!
        globalClickMonitor = NSEvent.addGlobalMonitorForEvents(
            matching: [.leftMouseDown, .rightMouseDown]
        ) { [weak self] _ in
            guard let self = self else { return }
            self.shopWindow?.close()
            self.settingsWindow?.close()
            if let ov = self.overlayWebView {
                ov.evaluateJavaScript(
                    "window.__onWoollyNativeCommand__ && window.__onWoollyNativeCommand__({ type: 'OUTSIDE_CLICK' });",
                    completionHandler: nil
                )
            }
        }

        localMouseMonitor = NSEvent.addLocalMonitorForEvents(
            matching: [.mouseMoved, .leftMouseDragged, .leftMouseDown, .rightMouseDown]
        ) { [weak self] ev in
            checkMouse()
            if ev.type == .leftMouseDown || ev.type == .rightMouseDown {
                if let self = self {
                    if let sw = self.shopWindow, ev.window !== sw {
                        sw.close()
                    }
                    if let stw = self.settingsWindow, ev.window !== stw {
                        stw.close()
                    }
                }
            }
            return ev
        }
    }

    private func evaluateNativeMouseHitbox() {
        guard !isPaused, !isSystemAsleep, !isDesktopOccluded, sheepAboveIcons,
              let win = overlayWindow else {
            if let win = overlayWindow, !win.ignoresMouseEvents {
                win.ignoresMouseEvents = true
            }
            return
        }

        if forceInteractiveAll {
            if win.ignoresMouseEvents { win.ignoresMouseEvents = false }
            return
        }

        let mouseLoc = NSEvent.mouseLocation
        let frame = win.frame
        guard frame.contains(mouseLoc) else {
            if !win.ignoresMouseEvents { win.ignoresMouseEvents = true }
            return
        }

        // Convert bottom-left Cocoa screen coord to top-left overlay window coord
        let pt = CGPoint(x: mouseLoc.x - frame.minX, y: frame.maxY - mouseLoc.y)
        let hit = nativeHitboxes.contains { $0.contains(pt) }

        win.allowKeyFocus = hit && hitboxNeedsKeyFocus
        if win.ignoresMouseEvents == hit {
            win.ignoresMouseEvents = !hit
        }
    }

    // MARK: Smart Fullscreen / Maximized App Occlusion Detector & Sleep Monitor (0% Battery Drain!)

    private func setupOcclusionAndPowerMonitors() {
        // Every 3 seconds, check if any normal window covers >= 90% of the visible desktop
        occlusionTimer = Timer.scheduledTimer(withTimeInterval: 3.0, repeats: true) { [weak self] _ in
            self?.checkDesktopOcclusion()
        }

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
        ws.addObserver(forName: NSWorkspace.activeSpaceDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.checkDesktopOcclusion()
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

    private func checkDesktopOcclusion() {
        guard !isPaused, !isSystemAsleep, let mainScreen = NSScreen.screens.first else { return }

        // Never mark occluded while user has WoollyDesk Shop or Settings open
        if shopWindow != nil || settingsWindow != nil {
            updateOccludedState(false)
            return
        }

        let screenRect = CGRect(
            x: 0,
            y: 0,
            width: mainScreen.frame.width,
            height: mainScreen.frame.height
        )
        let visibleThresholdArea = mainScreen.visibleFrame.width * mainScreen.visibleFrame.height * 0.91
        let myPid = ProcessInfo.processInfo.processIdentifier

        var covered = false
        if let infoList = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] {
            for info in infoList {
                guard let ownerPid = info[kCGWindowOwnerPID as String] as? Int32,
                      ownerPid != myPid,
                      let layer = info[kCGWindowLayer as String] as? Int,
                      layer == 0,
                      let alpha = info[kCGWindowAlpha as String] as? Double,
                      alpha > 0.85,
                      let boundsDict = info[kCGWindowBounds as String] as? [String: Any],
                      let winRect = CGRect(dictionaryRepresentation: boundsDict as CFDictionary) else {
                    continue
                }
                let inter = screenRect.intersection(winRect)
                if !inter.isNull && (inter.width * inter.height) >= visibleThresholdArea {
                    covered = true
                    break
                }
            }
        }
        updateOccludedState(covered)
    }

    private func updateOccludedState(_ occluded: Bool) {
        guard occluded != isDesktopOccluded else { return }
        isDesktopOccluded = occluded
        if occluded {
            overlayWindow?.ignoresMouseEvents = true
        }
        sendCommandToAll(type: "SET_OCCLUDED", payload: occluded)
    }

    private func setSystemSleep(_ asleep: Bool) {
        isSystemAsleep = asleep
        sendCommandToAll(type: "SET_OCCLUDED", payload: asleep)
        if asleep {
            overlayWindow?.orderOut(nil)
            wallpaperWindows.forEach { $0.orderOut(nil) }
            starsWindow?.orderOut(nil)
        } else if !isPaused {
            wallpaperWindows.forEach { $0.orderFront(nil) }
            overlayWindow?.orderFront(nil)
            starsWindow?.orderFront(nil)
            checkDesktopOcclusion()
        }
    }

    // MARK: Hanging Stars Window (only allocated if user enables "Over windows" stars)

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
        } else if starsWindow != nil {
            starsWebView?.configuration.userContentController.removeScriptMessageHandler(forName: "woollyNative")
            starsWindow?.close()
            starsWindow = nil
            starsWebView = nil
        }
    }

    // MARK: Floating Native Shop & Settings Windows (Released from RAM when closed)

    private func openShopPanel(tab: String = "farm") {
        updateOccludedState(false)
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
        win.delegate = self
        win.center()
        let wv = makeWebView(query: "?panel=shop&tab=\(tab)", transparent: false)
        win.contentView = wv
        win.makeKeyAndOrderFront(nil)
        shopWindow = win
        shopWebView = wv
    }

    private func openSettingsPanel() {
        updateOccludedState(false)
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
        win.delegate = self
        win.center()
        let wv = makeWebView(query: "?panel=settings", transparent: false)
        win.contentView = wv
        win.makeKeyAndOrderFront(nil)
        settingsWindow = win
        settingsWebView = wv
    }

    // MARK: Menu Bar Cloud-and-Sun Icon & Menu (with Built-in Clean Uninstall!)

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

        let gardenItem = NSMenuItem(title: "Garden & Flower Herbarium", action: #selector(onOpenGarden), keyEquivalent: "")
        gardenItem.target = self
        menu.addItem(gardenItem)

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

        let uninstallItem = NSMenuItem(title: "Uninstall WoollyDesk…", action: #selector(onUninstallApp), keyEquivalent: "")
        uninstallItem.target = self
        menu.addItem(uninstallItem)

        let quitItem = NSMenuItem(title: "Quit WoollyDesk", action: #selector(onQuit), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        statusItem.menu = menu
    }

    @objc private func onTogglePause() { sendCommandToAll(type: "TOGGLE_PAUSE", payload: nil) }
    @objc private func onOpenFarm() { openShopPanel(tab: "farm") }
    @objc private func onOpenGarden() { openShopPanel(tab: "garden") }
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

    @objc private func onUninstallApp() {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "Uninstall WoollyDesk?"
        alert.informativeText = "This will restore standard macOS desktop folder icons, move WoollyDesk.app and farm save data to the Trash, and close the app."
        alert.alertStyle = .warning
        alert.addButton(withTitle: "Move to Trash & Quit")
        alert.addButton(withTitle: "Cancel")

        if alert.runModal() == .alertFirstButtonReturn {
            folderManager.restoreAll()
            try? FileManager.default.trashItem(at: supportDir, resultingItemURL: nil)
            let bundleURL = Bundle.main.bundleURL
            if bundleURL.pathExtension == "app" {
                try? FileManager.default.trashItem(at: bundleURL, resultingItemURL: nil)
            }
            NSApp.terminate(nil)
        }
    }

    @objc private func onQuit() {
        NSApp.terminate(nil)
    }

    // MARK: WKScriptMessageHandler Bridge

    private func allWebViews() -> [WKWebView] {
        var list: [WKWebView] = []
        if let wp = wallpaperWebView { list.append(wp) }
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
        case "updateHitboxes":
            forceInteractiveAll = body["forceInteractive"] as? Bool ?? false
            hitboxNeedsKeyFocus = body["needsKey"] as? Bool ?? false
            if let rawRects = body["rects"] as? [[Double]] {
                nativeHitboxes = rawRects.compactMap { arr in
                    guard arr.count == 4 else { return nil }
                    return CGRect(x: arr[0], y: arr[1], width: arr[2], height: arr[3])
                }
            }
            evaluateNativeMouseHitbox()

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
            let isNight = body["isNight"] as? Bool ?? false

            currentSeason = season
            currentIsNight = isNight
            for bg in wallpaperViews {
                bg.updateAppearance(season: season, isNight: isNight)
            }

            if paused != isPaused {
                isPaused = paused
                pauseMenuItem.title = paused ? "Resume WoollyDesk" : "Pause Farm (0% CPU)"
                if paused {
                    overlayWindow?.orderOut(nil)
                    wallpaperWindows.forEach { $0.orderOut(nil) }
                } else {
                    wallpaperWindows.forEach { $0.orderFront(nil) }
                    overlayWindow?.orderFront(nil)
                    checkDesktopOcclusion()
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
