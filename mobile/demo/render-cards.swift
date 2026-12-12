import AppKit
import Foundation
let root = CommandLine.arguments[1]
let data = try Data(contentsOf: URL(fileURLWithPath: root + "/stages.json"))
let stages = try JSONSerialization.jsonObject(with: data) as! [[String:Any]]
func color(_ r:CGFloat,_ g:CGFloat,_ b:CGFloat)->NSColor{NSColor(srgbRed:r/255,green:g/255,blue:b/255,alpha:1)}
let peach=color(255,172,145),ink=color(232,222,240),soft=color(186,165,203)
for (index,stage) in stages.enumerated(){
 let image=NSImage(size:NSSize(width:1920,height:1080));image.lockFocusFlipped(true)
 color(28,21,39).setFill();NSBezierPath(rect:NSRect(x:0,y:0,width:1920,height:1080)).fill()
 color(45,33,59).setFill();NSBezierPath(roundedRect:NSRect(x:1304,y:0,width:544,height:1080),xRadius:28,yRadius:28).fill()
 func text(_ text:String,_ rect:NSRect,_ size:CGFloat,_ weight:NSFont.Weight,_ tint:NSColor){let p=NSMutableParagraphStyle();p.lineBreakMode = .byWordWrapping;p.lineSpacing = 9;text.draw(in:rect,withAttributes:[.font:NSFont.systemFont(ofSize:size,weight:weight),.foregroundColor:tint,.paragraphStyle:p])}
 text("K/ kerf",NSRect(x:88,y:70,width:1050,height:130),82,.bold,peach)
 text("POCKET   /   SOLANA TOKEN TRAIL",NSRect(x:92,y:194,width:1050,height:70),25,.medium,soft)
 text(String(format:"%02d / %02d",index+1,stages.count),NSRect(x:92,y:306,width:1000,height:58),28,.semibold,peach)
 text(stage["title"] as! String,NSRect(x:88,y:385,width:1110,height:270),76,.bold,ink)
 text(stage["label"] as! String,NSRect(x:92,y:686,width:1090,height:100),26,.semibold,peach)
 text(stage["caption"] as! String,NSRect(x:92,y:784,width:1070,height:130),31,.regular,ink)
 let voiceLabel=stage["voiceLabel"] as? String ?? "Synthetic Hinglish narration"
 text("Actual app capture · Android emulator\nOfficial Fake Wallet · \(voiceLabel)\nRewards are devnet test assets; no USD value.",NSRect(x:92,y:958,width:1100,height:110),22,.regular,soft)
 image.unlockFocus();let bitmap=NSBitmapImageRep(data:image.tiffRepresentation!)!;let png=bitmap.representation(using:.png,properties:[:])!;try png.write(to:URL(fileURLWithPath:root+"/"+(stage["id"] as! String)+"-card.png"))
}
