import Foundation
import Vision
import CoreImage
import CoreImage.CIFilterBuiltins
import ImageIO
import UniformTypeIdentifiers

// usage: cutout <in> <out.png>  — writes RGBA PNG with background removed
let args = CommandLine.arguments
let inURL = URL(fileURLWithPath: args[1])
let outURL = URL(fileURLWithPath: args[2])

guard let src = CGImageSourceCreateWithURL(inURL as CFURL, nil),
      let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else { fatalError("read") }

let req = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(cgImage: cg, options: [:])
try handler.perform([req])
guard let obs = req.results?.first else { fatalError("no subject") }

// pick the instance closest to image centre (Simhadri photo has a second person at the edge)
let all = obs.allInstances
var best = all.first!
var bestScore = Double.infinity
let maskFull = try obs.generateScaledMaskForImage(forInstances: all, from: handler)
for inst in all {
    let m = try obs.generateScaledMaskForImage(forInstances: [inst], from: handler)
    let ci = CIImage(cvPixelBuffer: m)
    // centroid via area average
    let w = ci.extent.width, h = ci.extent.height
    var sumX = 0.0, sumY = 0.0, n = 0.0
    CVPixelBufferLockBaseAddress(m, .readOnly)
    let base = CVPixelBufferGetBaseAddress(m)!.assumingMemoryBound(to: Float32.self)
    let stride = CVPixelBufferGetBytesPerRow(m) / 4
    for y in Swift.stride(from: 0, to: Int(h), by: 4) {
        for x in Swift.stride(from: 0, to: Int(w), by: 4) {
            let v = Double(base[y * stride + x])
            sumX += v * Double(x); sumY += v * Double(y); n += v
        }
    }
    CVPixelBufferUnlockBaseAddress(m, .readOnly)
    let cx = sumX / n / Double(w), cy = sumY / n / Double(h)
    let score = abs(cx - 0.5) - n / Double(w * h) // centred and large
    print("instance \(inst): centre=(\(String(format: "%.2f", cx)),\(String(format: "%.2f", cy))) area=\(String(format: "%.0f", n))")
    if score < bestScore { bestScore = score; best = inst }
}
_ = maskFull
let mask = try obs.generateScaledMaskForImage(forInstances: [best], from: handler)

let input = CIImage(cgImage: cg)
let maskCI = CIImage(cvPixelBuffer: mask)
let blend = CIFilter.blendWithMask()
blend.inputImage = input
blend.backgroundImage = CIImage.empty()
blend.maskImage = maskCI
let ctx = CIContext()
guard let out = blend.outputImage,
      let outCG = ctx.createCGImage(out, from: input.extent) else { fatalError("render") }
let dest = CGImageDestinationCreateWithURL(outURL as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, outCG, nil)
CGImageDestinationFinalize(dest)
print("ok \(outCG.width)x\(outCG.height) chose \(best)")
