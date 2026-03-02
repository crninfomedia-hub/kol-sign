# KOL Sign Lite - 轻量级合同签署系统

## 项目概述

一个最简单的在线合同签署系统，专注于 KOL Invoice 签署场景。

### 核心功能

1. **发起方（你）**
   - 上传 PDF/Invoice 文档
   - 在 PDF 预览界面上拖拽设置签名区域
   - 生成签署链接发送给 KOL
   
2. **签署方（KOL）**
   - 点击链接直接在预设位置签名
   - 支持手写签名或上传签名图片
   - 完成后自动生成带签名的 PDF

### 技术栈

- **前端**: React 18 + Vite + Tailwind CSS
- **PDF 渲染**: react-pdf
- **签名区域拖拽**: react-rnd
- **手写签名**: react-signature-canvas
- **后端**: Node.js + Express
- **PDF 处理**: pdf-lib
- **数据库**: SQLite（开发用）
- **文件存储**: 本地文件系统

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
cd server
npm install

# 安装前端依赖
cd client
npm install
```

### 2. 启动服务

```bash
# 终端1: 启动后端 (端口 3001)
cd server
npm run dev

# 终端2: 启动前端 (端口 5173)
cd client
npm run dev
```

### 3. 使用流程

1. 打开 http://localhost:5173
2. 上传一个 PDF 文件
3. 在 PDF 上拖拽添加签名框
4. 点击"发送签署"生成链接
5. 将链接发送给 KOL
6. KOL 点击链接 → 签名 → 完成

## 目录结构

```
kol-sign/
├── client/                 # 前端 React 应用
│   ├── src/
│   │   ├── components/    # React 组件
│   │   │   ├── PDFViewer.jsx      # PDF 预览组件
│   │   │   ├── SignatureField.jsx # 签名区域组件
│   │   │   ├── SignaturePad.jsx   # 手写签名板
│   │   │   └── ContractList.jsx   # 合同列表
│   │   ├── pages/
│   │   │   ├── Home.jsx          # 首页/仪表盘
│   │   │   ├── CreateContract.jsx # 创建合同
│   │   │   └── SignDocument.jsx   # 签署页面
│   │   ├── api/
│   │   │   └── client.js          # API 客户端
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/                 # 后端 Express 服务
│   ├── routes/
│   │   ├── contracts.js   # 合同相关 API
│   │   └── signing.js     # 签署相关 API
│   ├── utils/
│   │   └── pdf.js         # PDF 处理工具
│   ├── uploads/           # 上传的文件
│   ├── signed/            # 签署后的文件
│   ├── index.js
│   ├── database.js        # SQLite 数据库
│   └── package.json
│
└── README.md
```

## API 接口

### 合同管理

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/contracts | 创建合同，上传 PDF |
| GET | /api/contracts | 获取所有合同列表 |
| GET | /api/contracts/:id | 获取合同详情 |
| PUT | /api/contracts/:id/fields | 保存签名区域配置 |
| POST | /api/contracts/:id/send | 生成签署链接 |

### 签署流程

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/sign/:token | 获取签署页面信息 |
| POST | /api/sign/:token | 提交签名 |

## 数据模型

### contracts 表
```sql
CREATE TABLE contracts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  original_file TEXT,
  signed_file TEXT,
  access_token TEXT UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### signature_fields 表
```sql
CREATE TABLE signature_fields (
  id TEXT PRIMARY KEY,
  contract_id TEXT,
  page_number INTEGER,
  x REAL,
  y REAL,
  width REAL,
  height REAL,
  type TEXT DEFAULT 'signature',
  signer_name TEXT,
  FOREIGN KEY (contract_id) REFERENCES contracts(id)
);
```

## 核心功能说明

### 1. 签名区域拖拽设置

发起方在创建合同时：
1. PDF 渲染在画布上
2. 点击"添加签名框"按钮
3. 在 PDF 上拖拽到目标位置
4. 可调整大小和位置
5. 保存时将屏幕坐标转换为 PDF 坐标

### 2. 坐标转换

```
PDF 坐标 (后端使用)
- 原点: 左下角
- 单位: Points (72 DPI)

屏幕坐标 (前端使用)
- 原点: 左上角
- 单位: 像素

转换公式:
PDF_X = Screen_X * (PDF_Width / Screen_Width)
PDF_Y = PDF_Page_Height - (Screen_Y_Percent * PDF_Page_Height) - Field_Height
```

### 3. 签名合成

签署完成后，后端使用 pdf-lib 将签名图片嵌入到 PDF 的指定位置：
```javascript
const pngImage = await pdfDoc.embedPng(signatureData);
page.drawImage(pngImage, {
  x: field.x,
  y: field.y,
  width: field.width,
  height: field.height,
});
```

## 扩展建议

- [ ] 添加用户登录系统
- [ ] 支持多人顺序签署
- [ ] 添加合同模板功能
- [ ] 集成云存储（OSS/S3）
- [ ] 添加审计日志
- [ ] 支持更多文件格式
- [ ] 移动端优化

## 许可证

MIT
