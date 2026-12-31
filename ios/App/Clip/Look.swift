import SwiftUI

/// What makes this clip look like Maze Mind: its colours, its fonts and the game files it runs
enum Look {
    static let scripts = ["engine", "art", "sound"]
    static let edge: CGFloat = 12, tipHeight: CGFloat = 46       // the space beside the drawing, and above it for the tip
    static let page = Color(hex: 0x17614f), onPage = Color(hex: 0xffffff), shade = Color(hex: 0x2c1b45).opacity(0.55)
    static let card = Color(hex: 0xffffff), ink = Color(hex: 0x2c1b45), star = Color(hex: 0xffd23e)
    static let main = (back: Color(hex: 0xff7a2b), text: Color(hex: 0x2c1b45)), second = (back: Color(hex: 0xc3cff2), text: Color(hex: 0x2c1b45))
    static func title(_ size: CGFloat) -> Font { .custom("ClipFont-900", size: size, relativeTo: .title) }
    static func button(_ size: CGFloat) -> Font { .custom("ClipFont-900", size: size, relativeTo: .body) }
    static func text(_ size: CGFloat) -> Font { .custom("ClipFont-500", size: size, relativeTo: .body) }
}
