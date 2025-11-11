// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use serde::{Deserialize, Serialize};
use tauri_plugin_sql::{Migration, MigrationKind};
use chrono::{DateTime, Utc};

// 数据模型定义
#[derive(Debug, Serialize, Deserialize)]
pub struct Tag {
    id: i64,
    name: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Folder {
    id: i64,
    name: String,
    parent_id: Option<i64>,
    created_at: String,
    updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Document {
    id: i64,
    title: String,
    content: String,
    folder_id: Option<i64>,
    tags: Vec<String>,
    created_at: String,
    updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DocumentTag {
    document_id: i64,
    tag_name: String,
}

// 初始化数据库
#[tauri::command]
async fn init_database(app_handle: tauri::AppHandle) -> Result<(), String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 创建标签表
    pool.execute(r#"
        CREATE TABLE IF NOT EXISTS tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL
        )
    "#).map_err(|e| e.to_string())?;
    
    // 创建文件夹表
    pool.execute(r#"
        CREATE TABLE IF NOT EXISTS folders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            parent_id INTEGER REFERENCES folders(id),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE(name, parent_id)
        )
    "#).map_err(|e| e.to_string())?;
    
    // 创建文档表
    pool.execute(r#"
        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            folder_id INTEGER REFERENCES folders(id),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    "#).map_err(|e| e.to_string())?;
    
    // 创建文档标签关联表
    pool.execute(r#"
        CREATE TABLE IF NOT EXISTS document_tags (
            document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
            tag_name TEXT NOT NULL,
            PRIMARY KEY (document_id, tag_name)
        )
    "#).map_err(|e| e.to_string())?;
    
    Ok(())
}

// 文档相关操作
#[tauri::command]
async fn get_all_documents() -> Result<Vec<Document>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 获取所有文档
    let rows = pool.query("SELECT id, title, content, folder_id, created_at, updated_at FROM documents", &[])
        .map_err(|e| e.to_string())?;
    
    let mut documents = Vec::new();
    
    for row in rows {
        let id: i64 = row.get(0).map_err(|e| e.to_string())?;
        let title: String = row.get(1).map_err(|e| e.to_string())?;
        let content: String = row.get(2).map_err(|e| e.to_string())?;
        let folder_id: Option<i64> = row.get(3).map_err(|e| e.to_string())?;
        let created_at: String = row.get(4).map_err(|e| e.to_string())?;
        let updated_at: String = row.get(5).map_err(|e| e.to_string())?;
        
        // 获取文档的标签
        let tag_rows = pool.query(
            "SELECT tag_name FROM document_tags WHERE document_id = ?", 
            &[&id]
        ).map_err(|e| e.to_string())?;
        
        let mut tags = Vec::new();
        for tag_row in tag_rows {
            let tag_name: String = tag_row.get(0).map_err(|e| e.to_string())?;
            tags.push(tag_name);
        }
        
        documents.push(Document {
            id,
            title,
            content,
            folder_id,
            tags,
            created_at,
            updated_at,
        });
    }
    
    Ok(documents)
}

#[tauri::command]
async fn get_document(id: i64) -> Result<Option<Document>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 获取文档
    let rows = pool.query(
        "SELECT id, title, content, folder_id, created_at, updated_at FROM documents WHERE id = ?", 
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    if rows.is_empty() {
        return Ok(None);
    }
    
    let row = &rows[0];
    let id: i64 = row.get(0).map_err(|e| e.to_string())?;
    let title: String = row.get(1).map_err(|e| e.to_string())?;
    let content: String = row.get(2).map_err(|e| e.to_string())?;
    let folder_id: Option<i64> = row.get(3).map_err(|e| e.to_string())?;
    let created_at: String = row.get(4).map_err(|e| e.to_string())?;
    let updated_at: String = row.get(5).map_err(|e| e.to_string())?;
    
    // 获取文档的标签
    let tag_rows = pool.query(
        "SELECT tag_name FROM document_tags WHERE document_id = ?", 
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    let mut tags = Vec::new();
    for tag_row in tag_rows {
        let tag_name: String = tag_row.get(0).map_err(|e| e.to_string())?;
        tags.push(tag_name);
    }
    
    Ok(Some(Document {
        id,
        title,
        content,
        folder_id,
        tags,
        created_at,
        updated_at,
    }))
}

#[tauri::command]
async fn create_document(title: String, content: String, folder_id: Option<i64>, tags: Vec<String>) -> Result<Document, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    let now = Utc::now().to_rfc3339();
    
    // 插入文档
    pool.execute(
        "INSERT INTO documents (title, content, folder_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
        &[&title, &content, &folder_id, &now, &now]
    ).map_err(|e| e.to_string())?;
    
    // 获取插入的文档ID
    let rows = pool.query("SELECT last_insert_rowid()", &[]).map_err(|e| e.to_string())?;
    let id: i64 = rows[0].get(0).map_err(|e| e.to_string())?;
    
    // 插入标签关联
    for tag_name in &tags {
        // 确保标签存在
        pool.execute(
            "INSERT OR IGNORE INTO tags (name) VALUES (?)",
            &[&tag_name]
        ).map_err(|e| e.to_string())?;
        
        // 插入文档标签关联
        pool.execute(
            "INSERT OR IGNORE INTO document_tags (document_id, tag_name) VALUES (?, ?)",
            &[&id, &tag_name]
        ).map_err(|e| e.to_string())?;
    }
    
    Ok(Document {
        id,
        title,
        content,
        folder_id,
        tags,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
async fn update_document(id: i64, title: String, content: String, folder_id: Option<i64>, tags: Vec<String>) -> Result<Option<Document>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 检查文档是否存在
    let rows = pool.query("SELECT id FROM documents WHERE id = ?", &[&id]).map_err(|e| e.to_string())?;
    if rows.is_empty() {
        return Ok(None);
    }
    
    let now = Utc::now().to_rfc3339();
    
    // 更新文档
    pool.execute(
        "UPDATE documents SET title = ?, content = ?, folder_id = ?, updated_at = ? WHERE id = ?",
        &[&title, &content, &folder_id, &now, &id]
    ).map_err(|e| e.to_string())?;
    
    // 删除旧的标签关联
    pool.execute(
        "DELETE FROM document_tags WHERE document_id = ?",
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    // 插入新的标签关联
    for tag_name in &tags {
        // 确保标签存在
        pool.execute(
            "INSERT OR IGNORE INTO tags (name) VALUES (?)",
            &[&tag_name]
        ).map_err(|e| e.to_string())?;
        
        // 插入文档标签关联
        pool.execute(
            "INSERT OR IGNORE INTO document_tags (document_id, tag_name) VALUES (?, ?)",
            &[&id, &tag_name]
        ).map_err(|e| e.to_string())?;
    }
    
    // 获取更新后的文档信息
    get_document(id).await
}

#[tauri::command]
async fn delete_document(id: i64) -> Result<bool, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 检查文档是否存在
    let rows = pool.query("SELECT id FROM documents WHERE id = ?", &[&id]).map_err(|e| e.to_string())?;
    if rows.is_empty() {
        return Ok(false);
    }
    
    // 删除文档（会级联删除相关的标签关联）
    pool.execute(
        "DELETE FROM documents WHERE id = ?",
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    Ok(true)
}

#[tauri::command]
async fn search_documents(query: String) -> Result<Vec<Document>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    let search_pattern = format!("%{}%", query.to_lowercase());
    
    // 搜索文档标题或内容
    let rows = pool.query(
        "SELECT id, title, content, folder_id, created_at, updated_at 
         FROM documents 
         WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?",
        &[&search_pattern, &search_pattern]
    ).map_err(|e| e.to_string())?;
    
    // 搜索包含特定标签的文档
    let tag_rows = pool.query(
        "SELECT DISTINCT d.id, d.title, d.content, d.folder_id, d.created_at, d.updated_at 
         FROM documents d 
         JOIN document_tags dt ON d.id = dt.document_id 
         WHERE LOWER(dt.tag_name) LIKE ?",
        &[&search_pattern]
    ).map_err(|e| e.to_string())?;
    
    // 合并结果并去重
    let mut document_ids = std::collections::HashSet::new();
    let mut all_rows = Vec::new();
    
    for row in rows {
        let id: i64 = row.get(0).map_err(|e| e.to_string())?;
        if !document_ids.contains(&id) {
            document_ids.insert(id);
            all_rows.push(row);
        }
    }
    
    for row in tag_rows {
        let id: i64 = row.get(0).map_err(|e| e.to_string())?;
        if !document_ids.contains(&id) {
            document_ids.insert(id);
            all_rows.push(row);
        }
    }
    
    // 构建文档对象
    let mut documents = Vec::new();
    
    for row in all_rows {
        let id: i64 = row.get(0).map_err(|e| e.to_string())?;
        let title: String = row.get(1).map_err(|e| e.to_string())?;
        let content: String = row.get(2).map_err(|e| e.to_string())?;
        let folder_id: Option<i64> = row.get(3).map_err(|e| e.to_string())?;
        let created_at: String = row.get(4).map_err(|e| e.to_string())?;
        let updated_at: String = row.get(5).map_err(|e| e.to_string())?;
        
        // 获取文档的标签
        let tag_rows = pool.query(
            "SELECT tag_name FROM document_tags WHERE document_id = ?", 
            &[&id]
        ).map_err(|e| e.to_string())?;
        
        let mut tags = Vec::new();
        for tag_row in tag_rows {
            let tag_name: String = tag_row.get(0).map_err(|e| e.to_string())?;
            tags.push(tag_name);
        }
        
        documents.push(Document {
            id,
            title,
            content,
            folder_id,
            tags,
            created_at,
            updated_at,
        });
    }
    
    Ok(documents)
}

// 标签相关操作
#[tauri::command]
async fn get_all_tags() -> Result<Vec<Tag>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    let rows = pool.query("SELECT id, name FROM tags ORDER BY name", &[])
        .map_err(|e| e.to_string())?;
    
    let mut tags = Vec::new();
    
    for row in rows {
        let id: i64 = row.get(0).map_err(|e| e.to_string())?;
        let name: String = row.get(1).map_err(|e| e.to_string())?;
        
        tags.push(Tag { id, name });
    }
    
    Ok(tags)
}

#[tauri::command]
async fn create_tag(name: String) -> Result<Tag, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    let trimmed_name = name.trim().to_string();
    
    // 插入或获取标签
    pool.execute(
        "INSERT OR IGNORE INTO tags (name) VALUES (?)",
        &[&trimmed_name]
    ).map_err(|e| e.to_string())?;
    
    // 获取标签信息
    let rows = pool.query(
        "SELECT id, name FROM tags WHERE name = ?",
        &[&trimmed_name]
    ).map_err(|e| e.to_string())?;
    
    if rows.is_empty() {
        return Err("Failed to create or retrieve tag".to_string());
    }
    
    let row = &rows[0];
    let id: i64 = row.get(0).map_err(|e| e.to_string())?;
    let name: String = row.get(1).map_err(|e| e.to_string())?;
    
    Ok(Tag { id, name })
}

// 文件夹相关操作
#[tauri::command]
async fn get_all_folders() -> Result<Vec<Folder>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    let rows = pool.query(
        "SELECT id, name, parent_id, created_at, updated_at FROM folders ORDER BY name", 
        &[]
    ).map_err(|e| e.to_string())?;
    
    let mut folders = Vec::new();
    
    for row in rows {
        let id: i64 = row.get(0).map_err(|e| e.to_string())?;
        let name: String = row.get(1).map_err(|e| e.to_string())?;
        let parent_id: Option<i64> = row.get(2).map_err(|e| e.to_string())?;
        let created_at: String = row.get(3).map_err(|e| e.to_string())?;
        let updated_at: String = row.get(4).map_err(|e| e.to_string())?;
        
        folders.push(Folder {
            id,
            name,
            parent_id,
            created_at,
            updated_at,
        });
    }
    
    Ok(folders)
}

#[tauri::command]
async fn create_folder(name: String, parent_id: Option<i64>) -> Result<Folder, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    let now = Utc::now().to_rfc3339();
    
    // 插入文件夹
    pool.execute(
        "INSERT INTO folders (name, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?)",
        &[&name, &parent_id, &now, &now]
    ).map_err(|e| e.to_string())?;
    
    // 获取插入的文件夹ID
    let rows = pool.query("SELECT last_insert_rowid()", &[]).map_err(|e| e.to_string())?;
    let id: i64 = rows[0].get(0).map_err(|e| e.to_string())?;
    
    Ok(Folder {
        id,
        name,
        parent_id,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
async fn update_folder(id: i64, name: String, parent_id: Option<i64>) -> Result<Option<Folder>, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 检查文件夹是否存在并获取创建时间
    let rows = pool.query("SELECT id, created_at FROM folders WHERE id = ?", &[&id]).map_err(|e| e.to_string())?;
    if rows.is_empty() {
        return Ok(None);
    }
    
    let created_at: String = rows[0].get(1).map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // 更新文件夹
    pool.execute(
        "UPDATE folders SET name = ?, parent_id = ?, updated_at = ? WHERE id = ?",
        &[&name, &parent_id, &now, &id]
    ).map_err(|e| e.to_string())?;
    
    Ok(Some(Folder {
        id,
        name,
        parent_id,
        created_at,
        updated_at: now,
    }))
}

#[tauri::command]
async fn delete_folder(id: i64) -> Result<bool, String> {
    let sql = tauri_plugin_sql::TauriSql::default();
    let pool = sql.get_connection("zhiji.db").map_err(|e| e.to_string())?;
    
    // 检查文件夹是否存在
    let rows = pool.query("SELECT id FROM folders WHERE id = ?", &[&id]).map_err(|e| e.to_string())?;
    if rows.is_empty() {
        return Ok(false);
    }
    
    // 检查是否有子文件夹
    let child_rows = pool.query(
        "SELECT id FROM folders WHERE parent_id = ?", 
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    if !child_rows.is_empty() {
        return Err("Cannot delete folder with subfolders".to_string());
    }
    
    // 将该文件夹下的文档移到根目录
    pool.execute(
        "UPDATE documents SET folder_id = NULL WHERE folder_id = ?",
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    // 删除文件夹
    pool.execute(
        "DELETE FROM folders WHERE id = ?",
        &[&id]
    ).map_err(|e| e.to_string())?;
    
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            init_database,
            get_all_documents,
            get_document,
            create_document,
            update_document,
            delete_document,
            search_documents,
            get_all_tags,
            create_tag,
            get_all_folders,
            create_folder,
            update_folder,
            delete_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
