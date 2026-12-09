// Design Archive 데스크톱 앱: 서버(node server/main.ts)를 창 없이 켜고, 그 화면을 자기 창에 띄운다.
// 창을 닫으면 트레이로 숨고 서버 · 30분 분석은 계속 돈다. 트레이의 [종료]로만 끝난다.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::net::TcpStream;
use std::os::windows::process::CommandExt;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, RunEvent, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_autostart::ManagerExt;

const ADDR: &str = "127.0.0.1:4100";
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

struct Server(Mutex<Option<Child>>);

// ponytail: 저장소 위치를 빌드할 때 박아 둔다(이 기기 전용). 폴더를 옮기면 다시 빌드.
fn repo_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).parent().unwrap().to_path_buf()
}

fn server_up() -> bool {
    TcpStream::connect_timeout(&ADDR.parse().unwrap(), Duration::from_millis(300)).is_ok()
}

/// 서버가 꺼져 있으면 켜고 응답할 때까지(최대 10초) 기다린다. 이미 켜져 있으면 그걸 쓴다(None).
fn start_server() -> Option<Child> {
    if server_up() {
        return None;
    }
    let root = repo_root();
    std::fs::create_dir_all(root.join("data")).ok()?;
    let log = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(root.join("data").join("server.log"))
        .ok()?;
    let child = Command::new("node")
        .arg("server/main.ts")
        .current_dir(&root)
        .stdin(Stdio::null())
        .stdout(log.try_clone().ok()?)
        .stderr(log)
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .ok()?;
    for _ in 0..40 {
        if server_up() {
            break;
        }
        thread::sleep(Duration::from_millis(250));
    }
    Some(child)
}

fn show(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn main() {
    let hidden = std::env::args().any(|a| a == "--hidden");

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show(app)))
        .plugin(tauri_plugin_autostart::Builder::new().args(["--hidden"]).build())
        .setup(move |app| {
            let _ = app.autolaunch().enable(); // 로그인하면 트레이로 조용히 켜진다
            app.manage(Server(Mutex::new(start_server())));

            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(format!("http://{ADDR}").parse()?))
                .title("Design Archive")
                .inner_size(1280.0, 840.0)
                .min_inner_size(400.0, 500.0)
                .visible(!hidden)
                // 원본 페이지 링크(target=_blank)는 기본 브라우저로
                .on_new_window(|url, _| {
                    if matches!(url.scheme(), "http" | "https") {
                        let _ = Command::new("explorer").arg(url.as_str()).spawn();
                    }
                    NewWindowResponse::Deny
                })
                .build()?;

            let open = MenuItem::with_id(app, "open", "열기", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "종료", true, None::<&str>)?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Design Archive")
                .menu(&Menu::with_items(app, &[&open, &quit])?)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => show(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show(tray.app_handle());
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|w, e| {
            if let WindowEvent::CloseRequested { api, .. } = e {
                api.prevent_close();
                let _ = w.hide();
            }
        })
        .build(tauri::generate_context!())
        .expect("Design Archive 를 시작하지 못했어요")
        .run(|app, e| {
            if let RunEvent::Exit = e {
                // 이 앱이 켠 서버만 끈다
                if let Some(mut child) = app.state::<Server>().0.lock().unwrap().take() {
                    let _ = child.kill();
                }
            }
        });
}
