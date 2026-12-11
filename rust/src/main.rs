/*
 * 染色体图谱绘制器 —— Rust 重写版服务进程
 *   启动后自动打开浏览器访问本页面；关闭本窗口即可退出程序
 *   chromomap.exe --no-open   → 只启动服务，不自动开浏览器
 * 前端界面文件（index.html / app.js / engine.js 等）已编译进本程序。
 */
use rust_embed::RustEmbed;
use std::io::Write;
use std::process::Command;

#[derive(RustEmbed)]
#[folder = "../src"]
struct Assets;

fn mime_of(name: &str) -> &'static str {
    match name.rsplit('.').next() {
        Some("html") => "text/html; charset=utf-8",
        Some("js") => "application/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json") => "application/json; charset=utf-8",
        Some("svg") => "image/svg+xml",
        Some("png") => "image/png",
        _ => "application/octet-stream",
    }
}

/// 从 8377 起寻找可用端口
fn find_port(start: u16) -> u16 {
    for p in start..=8390 {
        if std::net::TcpListener::bind(("127.0.0.1", p)).is_ok() {
            return p;
        }
    }
    start
}

fn main() {
    let no_open = std::env::args().any(|a| a == "--no-open");
    let port = find_port(8377);
    let url = format!("http://127.0.0.1:{}/", port);

    let server = tiny_http::Server::http(("127.0.0.1", port)).expect("无法绑定本地端口");
    println!();
    println!("  染色体图谱绘制器（Rust 版）已启动");
    println!("  请在浏览器中访问: {}", url);
    println!("  关闭本窗口即可退出程序");
    println!();
    std::io::stdout().flush().ok();

    if !no_open {
        let _ = Command::new("cmd")
            .args(["/c", "start", "", &url])
            .spawn();
    }

    for request in server.incoming_requests() {
        let raw = request.url().to_string();
        // 去掉查询串并解码百分号编码
        let rel = raw.split('?').next().unwrap_or("/");
        let rel = percent_decode(rel);
        let rel = if rel == "/" || rel.is_empty() {
            "/index.html".to_string()
        } else {
            rel
        };
        // 只允许查找已编译进程序的资源，天然防止路径穿越
        let found = Assets::get(rel.trim_start_matches('/'));
        let resp = match found {
            Some(f) => tiny_http::Response::from_data(f.data)
                .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], mime_of(&rel).as_bytes()).unwrap())
                .with_header(tiny_http::Header::from_bytes(&b"Cache-Control"[..], b"no-store").unwrap()),
            None => tiny_http::Response::from_data(b"not found".to_vec()).with_status_code(404),
        };
        let _ = request.respond(resp);
    }
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hi = (bytes[i + 1] as char).to_digit(16);
            let lo = (bytes[i + 2] as char).to_digit(16);
            if let (Some(h), Some(l)) = (hi, lo) {
                out.push((h * 16 + l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}