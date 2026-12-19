// GMT World Clock — native macOS window (JavaScript for Automation + WebKit).
// Launched by Contents/MacOS/GMTWorldClock with the Resources path as argv[0].
ObjC.import('Cocoa');
ObjC.import('WebKit');

var app, win, webview, bridge, appDelegate;

function fetchText(urlString) {
  try {
    var req = $.NSMutableURLRequest.requestWithURLCachePolicyTimeoutInterval(
      $.NSURL.URLWithString(urlString), 1 /* ignore local cache */, 15);
    req.setValueForHTTPHeaderField('GMTWorldClock/1.0 (macOS)', 'User-Agent');
    var resp = Ref(), err = Ref();
    var data = $.NSURLConnection.sendSynchronousRequestReturningResponseError(req, resp, err);
    if (!data || data.isNil() || data.length === 0) return null;
    var s = $.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding);
    if (!s || s.isNil()) s = $.NSString.alloc.initWithDataEncoding(data, $.NSISOLatin1StringEncoding);
    return (s && !s.isNil()) ? s.js : null;
  } catch (e) {
    return null;
  }
}

ObjC.registerSubclass({
  name: 'GWCBridge',
  superclass: 'NSObject',
  methods: {
    'userContentController:didReceiveScriptMessage:': {
      types: ['void', ['id', 'id']],
      implementation: function (controller, message) {
        var body = ObjC.unwrap(message.body);
        var sp = String(body).indexOf(' ');
        var id = String(body).slice(0, sp);
        var url = String(body).slice(sp + 1);
        var text = /^https:\/\//.test(url) ? fetchText(url) : null;
        webview.evaluateJavaScriptCompletionHandler(
          'window.__nativeResolve(' + JSON.stringify(Number(id)) + ',' + JSON.stringify(text) + ')', function (result, error) {});
      }
    }
  }
});

ObjC.registerSubclass({
  name: 'GWCAppDelegate',
  superclass: 'NSObject',
  methods: {
    'applicationShouldTerminateAfterLastWindowClosed:': {
      types: ['bool', ['id']],
      implementation: function (sender) { return true; }
    },
    'reloadPage:': {
      types: ['void', ['id']],
      implementation: function (sender) { webview.reloadFromOrigin; }
    }
  }
});

function menuItem(title, action, key, target) {
  var it = $.NSMenuItem.alloc.initWithTitleActionKeyEquivalent(title, action, key);
  if (target) it.setTarget(target);
  return it;
}

function run(argv) {
  var res = (argv && argv.length) ? argv[0] : '.';
  app = $.NSApplication.sharedApplication;
  app.setActivationPolicy(0); // regular app: Dock icon + menu bar

  appDelegate = $.GWCAppDelegate.alloc.init;
  app.setDelegate(appDelegate);

  // Menu bar: app menu (About/Hide/Quit), Edit (copy), View (reload, full screen), Window
  var mainMenu = $.NSMenu.alloc.initWithTitle('Main');
  var appItem = $.NSMenuItem.alloc.init; mainMenu.addItem(appItem);
  var appMenu = $.NSMenu.alloc.initWithTitle('GMT World Clock');
  appMenu.addItem(menuItem('About GMT World Clock', 'orderFrontStandardAboutPanel:', ''));
  appMenu.addItem($.NSMenuItem.separatorItem);
  appMenu.addItem(menuItem('Hide GMT World Clock', 'hide:', 'h'));
  appMenu.addItem($.NSMenuItem.separatorItem);
  appMenu.addItem(menuItem('Quit GMT World Clock', 'terminate:', 'q'));
  appItem.setSubmenu(appMenu);

  var editItem = $.NSMenuItem.alloc.init; mainMenu.addItem(editItem);
  var editMenu = $.NSMenu.alloc.initWithTitle('Edit');
  editMenu.addItem(menuItem('Copy', 'copy:', 'c'));
  editMenu.addItem(menuItem('Select All', 'selectAll:', 'a'));
  editItem.setSubmenu(editMenu);

  var viewItem = $.NSMenuItem.alloc.init; mainMenu.addItem(viewItem);
  var viewMenu = $.NSMenu.alloc.initWithTitle('View');
  viewMenu.addItem(menuItem('Reload', 'reloadPage:', 'r', appDelegate));
  viewMenu.addItem(menuItem('Enter Full Screen', 'toggleFullScreen:', 'f'));
  viewItem.setSubmenu(viewMenu);

  var winItem = $.NSMenuItem.alloc.init; mainMenu.addItem(winItem);
  var winMenu = $.NSMenu.alloc.initWithTitle('Window');
  winMenu.addItem(menuItem('Minimize', 'performMiniaturize:', 'm'));
  winMenu.addItem(menuItem('Close', 'performClose:', 'w'));
  winItem.setSubmenu(winMenu);
  app.setMainMenu(mainMenu);

  // Window
  var rect = $.NSMakeRect(0, 0, 1440, 860);
  var style = 1 | 2 | 4 | 8; // titled | closable | miniaturizable | resizable
  win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer(rect, style, 2, false);
  win.setTitle('GMT World Clock');
  win.setMinSize($.NSMakeSize(980, 640));
  win.setReleasedWhenClosed(false);
  win.setBackgroundColor($.NSColor.colorWithSRGBRedGreenBlueAlpha(0.027, 0.063, 0.11, 1));
  win.setCollectionBehavior(1 << 7); // full-screen primary
  win.center;
  win.setFrameAutosaveName('GMTWorldClockMain');

  // WebView with a JS -> native bridge for feeds that block browser requests
  var conf = $.WKWebViewConfiguration.alloc.init;
  bridge = $.GWCBridge.alloc.init;
  conf.userContentController.addScriptMessageHandlerName(bridge, 'native');
  try { conf.preferences.setValueForKey($.NSNumber.numberWithBool(true), 'developerExtrasEnabled'); } catch (e) {}

  webview = $.WKWebView.alloc.initWithFrameConfiguration(rect, conf);
  webview.setAutoresizingMask(2 | 16); // width + height sizable
  try { webview.setValueForKey($.NSNumber.numberWithBool(false), 'drawsBackground'); } catch (e) {}
  win.setContentView(webview);

  var webDir = $.NSURL.fileURLWithPathIsDirectory(res + '/web', true);
  var index = $.NSURL.fileURLWithPath(res + '/web/index.html');
  webview.loadFileURLAllowingReadAccessToURL(index, webDir);

  win.makeKeyAndOrderFront(null);
  app.activateIgnoringOtherApps(true);
  app.run;
}
