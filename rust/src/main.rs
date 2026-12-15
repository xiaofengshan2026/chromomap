/*
 * 染色体图谱绘制器 —— Rust 重写版服务进程
 *   启动后自动打开浏览器访问本页面；关闭本窗口即可退出程序
 *   chromomap.exe --no-open   → 只启动服务，不自动开浏览器
 * 前端界面文件（index.html / app.js / engine.js 等）已编译进本程序。
 */
use rust_embed::RustEmbed;
use std::io::{Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::process::Command;
use std::time::Duration;

#[derive(RustEmbed)]
#[folder = "../src"]
struct Assets;

const MAX_HEADER_BYTES: usize = 16 * 1024;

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

/// 从 start 起直接绑定可用端口。绑定和监听在同一步完成，避免“先探测、后绑定”的竞态；
/// 若常用范围被占满，则退回系统分配的临时端口，保证程序仍能启动。
fn bind_listener(start: u16) -> (TcpListener, u16) {
    for p in start..=start.saturating_add(13) {
        if let Ok(listener) = TcpListener::bind(("127.0.0.1", p)) {
            return (listener, p);
        }
    }
    let listener = TcpListener::bind(("127.0.0.1", 0)).expect("无法绑定本地端口");
    let port = listener.local_addr().map(|addr| addr.port()).unwrap_or(0);
    (listener, port)
}

/// 每个连接一个线程，读完一行请求行和请求头即可响应；响应后主动关闭连接，
/// 避免长连接复用造成任何请求排队或偶发挂起。资源本身全部来自编译内置表。
fn handle_connection(mut stream: TcpStream) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(5)));
    let mut buf: Vec<u8> = Vec::with_capacity(1024);
    let mut chunk = [0u8; 1024];
    loop {
        let n = match stream.read(&mut chunk) {
            Ok(0) => return,
            Ok(n) => n,
            Err(_) => return,
        };
        buf.extend_from_slice(&chunk[..n]);
        if buf.windows(4).any(|w| w == b"\r\n\r\n") {
            break;
        }
        if buf.len() > MAX_HEADER_BYTES {
            return;
        }
    }

    let head = String::from_utf8_lossy(&buf);
    let mut parts = head.lines().next().unwrap_or("").split_whitespace();
    let method = parts.next().unwrap_or("");
    let target = parts.next().unwrap_or("");
    if method != "GET" && method != "HEAD" {
        send_response(
            &mut stream,
            "405 Method Not Allowed",
            "text/plain; charset=utf-8",
            b"method not allowed",
            true,
        );
        return;
    }
    if !target.starts_with('/') {
        send_response(
            &mut stream,
            "404 Not Found",
            "text/plain; charset=utf-8",
            b"not found",
            true,
        );
        return;
    }

    let raw_path = target.split('?').next().unwrap_or("/");
    let rel = percent_decode(raw_path);
    let rel = if rel == "/" || rel.is_empty() {
        "/index.html".to_string()
    } else {
        rel
    };
    // 只查找编译进程序的资源键，因此路径穿越 / 任意文件读取均不可能成功。
    match Assets::get(rel.trim_start_matches('/')) {
        Some(file) => send_response(
            &mut stream,
            "200 OK",
            mime_of(&rel),
            &file.data,
            method != "HEAD",
        ),
        None => send_response(
            &mut stream,
            "404 Not Found",
            "text/plain; charset=utf-8",
            b"not found",
            true,
        ),
    }
}

fn send_response(
    stream: &mut TcpStream,
    status: &str,
    content_type: &str,
    body: &[u8],
    send_body: bool,
) {
    let header = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n",
        body.len()
    );
    if stream.write_all(header.as_bytes()).is_ok() {
        if send_body {
            let _ = stream.write_all(body);
        }
        let _ = stream.flush();
    }
    let _ = stream.shutdown(Shutdown::Write);
}

fn main() {
    let no_open = std::env::args().any(|a| a == "--no-open");
    let (listener, port) = bind_listener(8377);
    let url = format!("http://127.0.0.1:{}/", port);

    println!();
    println!("  染色体图谱绘制器（Rust 版）已启动");
    println!("  请在浏览器中访问: {}", url);
    println!("  关闭本窗口即可退出程序");
    println!();
    std::io::stdout().flush().ok();

    if !no_open {
        let _ = Command::new("cmd").args(["/c", "start", "", &url]).spawn();
    }

    for stream in listener.incoming() {
        match stream {
            Ok(stream) => {
                std::thread::spawn(move || handle_connection(stream));
            }
            Err(_) => continue,
        }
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn percent_decode_handles_utf8_and_invalid_sequences() {
        assert_eq!(percent_decode("/a%20b"), "/a b");
        assert_eq!(percent_decode("%E6%9F%93%E8%89%B2%E4%BD%93"), "染色体");
        assert_eq!(percent_decode("/bad%2"), "/bad%2");
        assert_eq!(percent_decode("/%zz"), "/%zz");
    }

    #[test]
    fn embedded_assets_are_present_with_expected_mime_types() {
        for name in [
            "index.html",
            "style.css",
            "i18n.js",
            "engine.js",
            "browser-api.js",
            "app.js",
            "xlsx.full.min.js",
            "donate_qr.png",
            "favicon.svg",
        ] {
            let file =
                Assets::get(name).unwrap_or_else(|| panic!("missing embedded asset: {name}"));
            assert!(!file.data.is_empty(), "empty embedded asset: {name}");
        }
        assert_eq!(mime_of("index.html"), "text/html; charset=utf-8");
        assert_eq!(mime_of("app.js"), "application/javascript; charset=utf-8");
        assert_eq!(mime_of("donate_qr.png"), "image/png");
        assert_eq!(mime_of("favicon.svg"), "image/svg+xml");
        assert_eq!(mime_of("unknown.bin"), "application/octet-stream");
    }

    #[test]
    fn bind_listener_falls_back_when_first_port_is_occupied() {
        let occupied = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let start = occupied.local_addr().unwrap().port();
        let (listener, port) = bind_listener(start);
        assert_ne!(port, start);
        assert_eq!(listener.local_addr().unwrap().port(), port);
    }

    fn request_once(req: &[u8]) -> String {
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let port = listener.local_addr().unwrap().port();
        let server = std::thread::spawn(move || {
            let (stream, _) = listener.accept().unwrap();
            handle_connection(stream);
        });
        let mut client = TcpStream::connect(("127.0.0.1", port)).unwrap();
        client.write_all(req).unwrap();
        client.flush().unwrap();
        let mut out = Vec::new();
        client.read_to_end(&mut out).unwrap();
        server.join().unwrap();
        String::from_utf8_lossy(&out).into_owned()
    }

    #[test]
    fn serves_index_and_404_over_tcp() {
        let ok = request_once(b"GET / HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n");
        assert!(ok.starts_with("HTTP/1.1 200 OK"));
        assert!(ok.contains("Content-Type: text/html; charset=utf-8"));
        assert!(ok.contains("Connection: close"));
        assert!(ok.contains("染色体图谱绘制器"));
        let missing = request_once(b"GET /missing HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n");
        assert!(missing.starts_with("HTTP/1.1 404 Not Found"));
        let blocked =
            request_once(b"GET /%2e%2e/%2e%2e/Cargo.toml HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n");
        assert!(blocked.starts_with("HTTP/1.1 404 Not Found"));
    }
}
