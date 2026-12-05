// Renders every page of a PDF to PNG at 1920 px wide: slide-01.png, slide-02.png, ...
//   pdf2png <file.pdf> <out-dir>
import AppKit
import PDFKit

let args = CommandLine.arguments
guard args.count == 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    FileHandle.standardError.write("usage: pdf2png <file.pdf> <out-dir>\n".data(using: .utf8)!)
    exit(1)
}
try FileManager.default.createDirectory(atPath: args[2], withIntermediateDirectories: true)
for i in 0..<doc.pageCount {
    let page = doc.page(at: i)!
    let box = page.bounds(for: .mediaBox)
    let scale = 1920 / box.width
    let image = page.thumbnail(of: NSSize(width: box.width * scale, height: box.height * scale), for: .mediaBox)
    let rep = NSBitmapImageRep(data: image.tiffRepresentation!)!
    let path = String(format: "%@/slide-%02d.png", args[2], i + 1)
    try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}
print("rendered \(doc.pageCount) slides to \(args[2])")
