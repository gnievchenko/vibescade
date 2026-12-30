import Foundation
import CoreGraphics
import ImageIO
import AVFoundation
import UniformTypeIdentifiers

struct GameVisual {
    let slug: String
    let title: String
    let theme: String
    let bg1: (CGFloat, CGFloat, CGFloat)
    let bg2: (CGFloat, CGFloat, CGFloat)
    let accent1: (CGFloat, CGFloat, CGFloat)
    let accent2: (CGFloat, CGFloat, CGFloat)
}

let games: [GameVisual] = [
    GameVisual(slug: "skyline-canyon-aces", title: "SKYLINE CANYON", theme: "flight",
               bg1: (0.04, 0.06, 0.16), bg2: (0.14, 0.04, 0.24), accent1: (0.13, 0.83, 0.93), accent2: (0.98, 0.45, 0.09)),
    GameVisual(slug: "hyperdrift-tokyo-2099", title: "HYPERDRIFT 2099", theme: "racing",
               bg1: (0.07, 0.02, 0.15), bg2: (0.24, 0.04, 0.20), accent1: (0.95, 0.25, 0.65), accent2: (0.13, 0.88, 0.95)),
    GameVisual(slug: "astro-swarm-blitz", title: "ASTRO SWARM", theme: "shooter",
               bg1: (0.02, 0.04, 0.12), bg2: (0.05, 0.10, 0.22), accent1: (0.22, 0.95, 0.65), accent2: (0.98, 0.78, 0.18)),
    GameVisual(slug: "hex-siege-tactics", title: "HEX SIEGE", theme: "hex",
               bg1: (0.04, 0.09, 0.14), bg2: (0.08, 0.16, 0.20), accent1: (0.20, 0.85, 0.75), accent2: (0.98, 0.55, 0.20)),
    GameVisual(slug: "brawl-tanks-io", title: "BRAWL TANKS", theme: "tanks",
               bg1: (0.08, 0.06, 0.12), bg2: (0.14, 0.08, 0.18), accent1: (0.96, 0.32, 0.38), accent2: (0.35, 0.78, 0.98)),
    GameVisual(slug: "prism-drop", title: "PRISM DROP", theme: "prism",
               bg1: (0.05, 0.04, 0.16), bg2: (0.12, 0.06, 0.28), accent1: (0.68, 0.42, 0.98), accent2: (0.18, 0.92, 0.98)),
    GameVisual(slug: "cyber-striker-penalty", title: "CYBER STRIKER", theme: "sports",
               bg1: (0.03, 0.12, 0.09), bg2: (0.04, 0.20, 0.16), accent1: (0.28, 0.96, 0.52), accent2: (0.98, 0.85, 0.22)),
    GameVisual(slug: "blade-runner-rooftops", title: "ROOFTOP RUNNER", theme: "runner",
               bg1: (0.06, 0.05, 0.15), bg2: (0.18, 0.06, 0.22), accent1: (0.98, 0.36, 0.56), accent2: (0.24, 0.82, 0.98)),
    GameVisual(slug: "orbit-slingshot", title: "ORBIT SLINGSHOT", theme: "orbit",
               bg1: (0.02, 0.03, 0.10), bg2: (0.09, 0.05, 0.22), accent1: (0.98, 0.68, 0.22), accent2: (0.42, 0.65, 0.98)),
    GameVisual(slug: "turbo-kart-micro", title: "TURBO KART", theme: "kart",
               bg1: (0.07, 0.08, 0.14), bg2: (0.12, 0.12, 0.20), accent1: (0.98, 0.82, 0.16), accent2: (0.96, 0.28, 0.44)),
    GameVisual(slug: "dungeon-dice-dash", title: "DUNGEON DICE", theme: "hex",
               bg1: (0.11, 0.05, 0.10), bg2: (0.20, 0.08, 0.14), accent1: (0.98, 0.62, 0.20), accent2: (0.72, 0.42, 0.98)),
    GameVisual(slug: "laser-pong-royale", title: "LASER PONG", theme: "prism",
               bg1: (0.03, 0.06, 0.14), bg2: (0.08, 0.10, 0.24), accent1: (0.18, 0.92, 0.98), accent2: (0.98, 0.32, 0.72)),
]

let width = 640
let height = 360
let fps: Int32 = 24
let totalFrames = 60 // 2.5 seconds seamless loop

let outDir = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "seed-assets")
let thumbDir = outDir.appendingPathComponent("thumbnails")
let videoDir = outDir.appendingPathComponent("videos")

try FileManager.default.createDirectory(at: thumbDir, withIntermediateDirectories: true)
try FileManager.default.createDirectory(at: videoDir, withIntermediateDirectories: true)

func color(_ c: (CGFloat, CGFloat, CGFloat), alpha: CGFloat = 1.0) -> CGColor {
    CGColor(red: c.0, green: c.1, blue: c.2, alpha: alpha)
}

func drawFrame(ctx: CGContext, game: GameVisual, t: CGFloat) {
    let w = CGFloat(width)
    let h = CGFloat(height)
    let colorSpace = CGColorSpaceCreateDeviceRGB()

    // Background gradient
    if let grad = CGGradient(colorsSpace: colorSpace,
                             colors: [color(game.bg1), color(game.bg2)] as CFArray,
                             locations: [0.0, 1.0]) {
        ctx.drawLinearGradient(grad, start: CGPoint(x: 0, y: h), end: CGPoint(x: w, y: 0), options: [])
    }

    // Subtle arcade horizon / perspective grid
    ctx.saveGState()
    ctx.setStrokeColor(color(game.accent1, alpha: 0.18))
    ctx.setLineWidth(1.2)
    let horizonY: CGFloat = h * 0.42
    for i in -8...8 {
        let xTop = w * 0.5 + CGFloat(i) * 28
        let xBot = w * 0.5 + CGFloat(i) * 105
        ctx.move(to: CGPoint(x: xTop, y: horizonY))
        ctx.addLine(to: CGPoint(x: xBot, y: 0))
    }
    for row in 0..<8 {
        let prog = (CGFloat(row) / 8.0 + t).truncatingRemainder(dividingBy: 1.0)
        let y = horizonY * (1.0 - prog * prog)
        ctx.move(to: CGPoint(x: 0, y: y))
        ctx.addLine(to: CGPoint(x: w, y: y))
    }
    ctx.strokePath()
    ctx.restoreGState()

    // Ambient sun/orb glow
    ctx.saveGState()
    let orbX = w * (0.5 + 0.08 * sin(t * .pi * 2))
    let orbY = h * 0.62
    if let rad = CGGradient(colorsSpace: colorSpace,
                            colors: [color(game.accent2, alpha: 0.45), color(game.accent2, alpha: 0.0)] as CFArray,
                            locations: [0.0, 1.0]) {
        ctx.drawRadialGradient(rad, startCenter: CGPoint(x: orbX, y: orbY), startRadius: 8,
                               endCenter: CGPoint(x: orbX, y: orbY), endRadius: 150, options: [])
    }
    ctx.restoreGState()

    // Theme-specific lively arcade animation
    let phase = t * .pi * 2
    switch game.theme {
    case "flight":
        // Glowing concentric canyon rings rushing toward camera
        for i in 0..<5 {
            let p = (CGFloat(i) / 5.0 + t).truncatingRemainder(dividingBy: 1.0)
            let radius = 16 + p * 170
            let cx = w * 0.5 + sin(phase + CGFloat(i)) * 45 * (1 - p)
            let cy = h * 0.52 + cos(phase + CGFloat(i)) * 22 * (1 - p)
            ctx.setStrokeColor(color(i % 2 == 0 ? game.accent1 : game.accent2, alpha: 0.25 + p * 0.7))
            ctx.setLineWidth(2 + p * 4)
            ctx.strokeEllipse(in: CGRect(x: cx - radius, y: cy - radius * 0.65, width: radius * 2, height: radius * 1.3))
        }
        // Sleek delta wing jet
        let jetX = w * 0.5 + sin(phase) * 75
        let jetY = h * 0.36 + cos(phase * 2) * 18
        ctx.setFillColor(color(game.accent1, alpha: 0.95))
        ctx.beginPath()
        ctx.move(to: CGPoint(x: jetX, y: jetY + 26))
        ctx.addLine(to: CGPoint(x: jetX - 38, y: jetY - 12))
        ctx.addLine(to: CGPoint(x: jetX, y: jetY - 2))
        ctx.addLine(to: CGPoint(x: jetX + 38, y: jetY - 12))
        ctx.closePath()
        ctx.fillPath()
        // Thruster flame
        ctx.setFillColor(color(game.accent2, alpha: 0.95))
        ctx.fillEllipse(in: CGRect(x: jetX - 7, y: jetY - 16, width: 14, height: 14))

    case "racing", "kart":
        // Curved synthwave road stripes
        ctx.setFillColor(color((0.06, 0.06, 0.12), alpha: 0.85))
        ctx.beginPath()
        ctx.move(to: CGPoint(x: w * 0.36, y: h * 0.52))
        ctx.addLine(to: CGPoint(x: w * 0.64, y: h * 0.52))
        ctx.addLine(to: CGPoint(x: w * 0.92, y: 0))
        ctx.addLine(to: CGPoint(x: w * 0.08, y: 0))
        ctx.closePath()
        ctx.fillPath()

        // Road side neon rails
        ctx.setStrokeColor(color(game.accent1, alpha: 0.95))
        ctx.setLineWidth(4)
        ctx.move(to: CGPoint(x: w * 0.36, y: h * 0.52))
        ctx.addLine(to: CGPoint(x: w * 0.08, y: 0))
        ctx.move(to: CGPoint(x: w * 0.64, y: h * 0.52))
        ctx.addLine(to: CGPoint(x: w * 0.92, y: 0))
        ctx.strokePath()

        // Moving center dashes
        ctx.setFillColor(color(game.accent2, alpha: 0.9))
        for i in 0..<6 {
            let p = (CGFloat(i) / 6.0 + t * 2).truncatingRemainder(dividingBy: 1.0)
            let y = h * 0.50 * (1 - p * p)
            let dashW = 4 + p * 10
            let dashH = 6 + p * 22
            ctx.fill(CGRect(x: w * 0.5 - dashW / 2, y: y, width: dashW, height: dashH))
        }

        // Drifting neon car
        let carX = w * 0.5 + sin(phase) * 90
        let carY = h * 0.18
        ctx.setFillColor(color(game.accent1, alpha: 0.95))
        ctx.fill(CGRect(x: carX - 42, y: carY, width: 84, height: 28))
        ctx.setFillColor(color(game.accent2, alpha: 1.0))
        ctx.fill(CGRect(x: carX - 36, y: carY + 5, width: 16, height: 8))
        ctx.fill(CGRect(x: carX + 20, y: carY + 5, width: 16, height: 8))

    case "shooter":
        // Starfield + laser volley + enemy swarm
        for i in 0..<24 {
            let sx = CGFloat((i * 97) % width)
            let sy = (CGFloat((i * 53) % height) - t * 240 + h * 2).truncatingRemainder(dividingBy: h)
            ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.55))
            ctx.fill(CGRect(x: sx, y: sy, width: 3, height: 3))
        }
        let shipX = w * 0.5 + sin(phase) * 140
        // Lasers
        ctx.setFillColor(color(game.accent1, alpha: 0.95))
        for b in 0..<4 {
            let by = (h * 0.24 + CGFloat(b) * 80 + t * 320).truncatingRemainder(dividingBy: h)
            ctx.fill(CGRect(x: shipX - 3, y: by, width: 6, height: 24))
        }
        // Enemies
        for e in 0..<6 {
            let ex = w * (0.18 + CGFloat(e) * 0.13) + cos(phase + CGFloat(e)) * 22
            let ey = h * 0.72 + sin(phase * 2 + CGFloat(e)) * 18
            ctx.setFillColor(color(game.accent2, alpha: 0.92))
            ctx.fillEllipse(in: CGRect(x: ex - 16, y: ey - 16, width: 32, height: 32))
        }
        // Ship
        ctx.setFillColor(color(game.accent1, alpha: 1.0))
        ctx.beginPath()
        ctx.move(to: CGPoint(x: shipX, y: h * 0.24))
        ctx.addLine(to: CGPoint(x: shipX - 24, y: h * 0.12))
        ctx.addLine(to: CGPoint(x: shipX + 24, y: h * 0.12))
        ctx.closePath()
        ctx.fillPath()

    case "hex":
        // Glowing tactical hex grid with pulsing captured tiles
        let cols = 7
        let rows = 4
        let size: CGFloat = 34
        for r in 0..<rows {
            for c in 0..<cols {
                let cx = 115 + CGFloat(c) * (size * 1.95) + (r % 2 == 1 ? size : 0)
                let cy = 85 + CGFloat(r) * (size * 1.65)
                let pulse = sin(phase + CGFloat(r + c) * 0.7)
                let isHot = (r + c) % 3 == 0
                ctx.beginPath()
                for k in 0..<6 {
                    let ang = CGFloat(k) * .pi / 3.0 + .pi / 6.0
                    let px = cx + cos(ang) * (size - 3)
                    let py = cy + sin(ang) * (size - 3)
                    if k == 0 { ctx.move(to: CGPoint(x: px, y: py)) }
                    else { ctx.addLine(to: CGPoint(x: px, y: py)) }
                }
                ctx.closePath()
                ctx.setFillColor(color(isHot ? game.accent2 : game.accent1, alpha: 0.22 + 0.25 * (pulse * 0.5 + 0.5)))
                ctx.fillPath()
                ctx.setStrokeColor(color(isHot ? game.accent2 : game.accent1, alpha: 0.85))
                ctx.setLineWidth(2)
                ctx.strokePath()
            }
        }

    case "tanks":
        // Multiplayer neon arena walls + 3 dueling tanks + bouncing shells
        ctx.setStrokeColor(color(game.accent2, alpha: 0.6))
        ctx.setLineWidth(4)
        ctx.stroke(CGRect(x: 50, y: 40, width: w - 100, height: h - 80))
        ctx.setFillColor(color((0.2, 0.25, 0.38), alpha: 0.9))
        ctx.fill(CGRect(x: 220, y: 120, width: 30, height: 120))
        ctx.fill(CGRect(x: 390, y: 120, width: 30, height: 120))

        let t1x = 130 + cos(phase) * 35
        let t1y = 180 + sin(phase) * 55
        let t2x = 500 - cos(phase) * 35
        let t2y = 180 - sin(phase) * 55

        ctx.setFillColor(color(game.accent1, alpha: 0.95))
        ctx.fill(CGRect(x: t1x - 20, y: t1y - 16, width: 40, height: 32))
        ctx.setFillColor(color(game.accent2, alpha: 0.95))
        ctx.fill(CGRect(x: t2x - 20, y: t2y - 16, width: 40, height: 32))

        // Glowing shell flying across
        let sx = 150 + t * 340
        let sy = 180 + sin(phase * 3) * 40
        ctx.setFillColor(CGColor(red: 1, green: 0.95, blue: 0.5, alpha: 1))
        ctx.fillEllipse(in: CGRect(x: sx - 8, y: sy - 8, width: 16, height: 16))

    case "prism":
        // Refracting neon laser beams & crystal blocks
        let beamY = h * 0.5 + sin(phase) * 70
        ctx.setStrokeColor(color(game.accent1, alpha: 0.95))
        ctx.setLineWidth(5)
        ctx.move(to: CGPoint(x: 40, y: beamY))
        ctx.addLine(to: CGPoint(x: w * 0.45, y: h * 0.5))
        ctx.addLine(to: CGPoint(x: w - 40, y: h - beamY))
        ctx.strokePath()

        ctx.setStrokeColor(color(game.accent2, alpha: 0.9))
        ctx.setLineWidth(3)
        ctx.move(to: CGPoint(x: w * 0.45, y: h * 0.5))
        ctx.addLine(to: CGPoint(x: w * 0.78, y: h * 0.18 + cos(phase) * 40))
        ctx.strokePath()

        // Rotating crystal prism
        ctx.saveGState()
        ctx.translateBy(x: w * 0.45, y: h * 0.5)
        ctx.rotate(by: phase * 0.5)
        ctx.setFillColor(color(game.accent2, alpha: 0.35))
        ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.9))
        ctx.setLineWidth(2.5)
        ctx.fill(CGRect(x: -36, y: -36, width: 72, height: 72))
        ctx.stroke(CGRect(x: -36, y: -36, width: 72, height: 72))
        ctx.restoreGState()

    case "sports":
        // Neon cyber goal + curving plasma soccer ball
        ctx.setStrokeColor(color(game.accent1, alpha: 0.9))
        ctx.setLineWidth(5)
        ctx.stroke(CGRect(x: 150, y: 120, width: 340, height: 180))
        // Robo keeper sliding
        let keeperX = 320 + sin(phase) * 110
        ctx.setFillColor(color(game.accent2, alpha: 0.9))
        ctx.fill(CGRect(x: keeperX - 28, y: 130, width: 56, height: 90))
        // Curving ball
        let bx = 320 + sin(phase * 1.5) * 120 * t
        let by = 40 + t * 210
        let bSize = 36 - t * 14
        ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
        ctx.fillEllipse(in: CGRect(x: bx - bSize/2, y: by - bSize/2, width: bSize, height: bSize))

    case "runner":
        // Scrolling cyberpunk rooftops + leaping runner + grapple arc
        for i in 0..<7 {
            let bx = (CGFloat(i) * 130 - t * 260 + 910).truncatingRemainder(dividingBy: 910) - 130
            let bh = 80 + CGFloat((i * 47) % 90)
            ctx.setFillColor(color((0.08, 0.10, 0.18), alpha: 0.95))
            ctx.fill(CGRect(x: bx, y: 0, width: 105, height: bh))
            ctx.setFillColor(color(game.accent1, alpha: 0.85))
            ctx.fill(CGRect(x: bx, y: bh - 5, width: 105, height: 5))
        }
        let rx = w * 0.35
        let ry = 175 + abs(sin(phase)) * 70
        ctx.setStrokeColor(color(game.accent2, alpha: 0.9))
        ctx.setLineWidth(2.5)
        ctx.move(to: CGPoint(x: rx, y: ry))
        ctx.addLine(to: CGPoint(x: rx + 110, y: h - 30))
        ctx.strokePath()
        ctx.setFillColor(color(game.accent2, alpha: 1.0))
        ctx.fillEllipse(in: CGRect(x: rx - 14, y: ry - 14, width: 28, height: 28))

    default: // orbit
        // Pulsing black hole + orbiting neon probes
        let cx = w * 0.5
        let cy = h * 0.5
        for ring in 1...3 {
            let r = CGFloat(ring) * 52
            ctx.setStrokeColor(color(game.accent2, alpha: 0.35))
            ctx.setLineWidth(1.5)
            ctx.strokeEllipse(in: CGRect(x: cx - r, y: cy - r * 0.72, width: r * 2, height: r * 1.44))

            let px = cx + cos(phase * CGFloat(4 - ring) + CGFloat(ring)) * r
            let py = cy + sin(phase * CGFloat(4 - ring) + CGFloat(ring)) * r * 0.72
            ctx.setFillColor(color(ring % 2 == 0 ? game.accent1 : game.accent2, alpha: 1.0))
            ctx.fillEllipse(in: CGRect(x: px - 10, y: py - 10, width: 20, height: 20))
        }
        ctx.setFillColor(CGColor(red: 0.02, green: 0.02, blue: 0.05, alpha: 1))
        ctx.fillEllipse(in: CGRect(x: cx - 26, y: cy - 26, width: 52, height: 52))
        ctx.setStrokeColor(color(game.accent1, alpha: 0.95))
        ctx.setLineWidth(3)
        ctx.strokeEllipse(in: CGRect(x: cx - 28, y: cy - 28, width: 56, height: 56))
    }

    // Subtle arcade HUD scanline / corner frame
    ctx.setStrokeColor(color(game.accent1, alpha: 0.45))
    ctx.setLineWidth(2)
    ctx.move(to: CGPoint(x: 18, y: h - 38)); ctx.addLine(to: CGPoint(x: 18, y: h - 18)); ctx.addLine(to: CGPoint(x: 42, y: h - 18))
    ctx.move(to: CGPoint(x: w - 42, y: h - 18)); ctx.addLine(to: CGPoint(x: w - 18, y: h - 18)); ctx.addLine(to: CGPoint(x: w - 18, y: h - 38))
    ctx.strokePath()
}

func savePng(game: GameVisual, to url: URL) throws {
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(
        data: nil,
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: width * 4,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return }

    drawFrame(ctx: ctx, game: game, t: 0.28)
    guard let cgImage = ctx.makeImage(),
          let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        return
    }
    CGImageDestinationAddImage(dest, cgImage, nil)
    CGImageDestinationFinalize(dest)
}

func saveMp4(game: GameVisual, to url: URL) throws {
    if FileManager.default.fileExists(atPath: url.path) {
        try FileManager.default.removeItem(at: url)
    }
    let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true
    let settings: [String: Any] = [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: width,
        AVVideoHeightKey: height,
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 900_000,
        ],
    ]
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
    input.expectsMediaDataInRealTime = false

    let attrs: [String: Any] = [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height,
    ]
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: attrs)
    writer.add(input)
    guard writer.startWriting() else {
        throw NSError(domain: "VibescadeMedia", code: 1, userInfo: [NSLocalizedDescriptionKey: "startWriting failed: \(String(describing: writer.error))"])
    }
    writer.startSession(atSourceTime: .zero)

    let colorSpace = CGColorSpaceCreateDeviceRGB()
    for frame in 0..<totalFrames {
        while !input.isReadyForMoreMediaData {
            usleep(1000)
        }
        var pixelBuffer: CVPixelBuffer?
        guard let pool = adaptor.pixelBufferPool else {
            throw NSError(domain: "VibescadeMedia", code: 2, userInfo: [NSLocalizedDescriptionKey: "pixelBufferPool nil: \(String(describing: writer.error))"])
        }
        CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, pool, &pixelBuffer)
        guard let pb = pixelBuffer else { continue }
        CVPixelBufferLockBaseAddress(pb, [])
        if let base = CVPixelBufferGetBaseAddress(pb),
           let ctx = CGContext(
               data: base,
               width: width,
               height: height,
               bitsPerComponent: 8,
               bytesPerRow: CVPixelBufferGetBytesPerRow(pb),
               space: colorSpace,
               bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
           ) {
            let t = CGFloat(frame) / CGFloat(totalFrames)
            drawFrame(ctx: ctx, game: game, t: t)
        }
        CVPixelBufferUnlockBaseAddress(pb, [])
        let pts = CMTime(value: CMTimeValue(frame), timescale: fps)
        if !adaptor.append(pb, withPresentationTime: pts) {
            throw NSError(domain: "VibescadeMedia", code: 3, userInfo: [NSLocalizedDescriptionKey: "append failed at frame \(frame): \(String(describing: writer.error))"])
        }
    }

    input.markAsFinished()
    let sem = DispatchSemaphore(value: 0)
    writer.finishWriting { sem.signal() }
    sem.wait()
    if writer.status != .completed {
        throw NSError(domain: "VibescadeMedia", code: 4, userInfo: [NSLocalizedDescriptionKey: "finishWriting status=\(writer.status.rawValue) error=\(String(describing: writer.error))"])
    }
}

for game in games {
    let thumbUrl = thumbDir.appendingPathComponent("\(game.slug).png")
    let videoUrl = videoDir.appendingPathComponent("\(game.slug).mp4")
    try savePng(game: game, to: thumbUrl)
    try saveMp4(game: game, to: videoUrl)
    print("Generated media for \(game.slug)")
}
print("All \(games.count) thumbnails & looping MP4 clips generated.")
