# 🍳 CookWithPrem (Cook With Prem)

<p align="center">
  <b>Official Digital Recipe Book by Prem Sagar Pandey — 88 Step-by-Step Indian &amp; Student Recipes powered by a custom C++ HTTP web server.</b>
</p>

<p align="center">
  🌐 <strong>Live Website: <a href="https://cook-with-prem.vercel.app/">https://cook-with-prem.vercel.app/</a></strong> &nbsp;|&nbsp;
  📖 <a href="https://cook-with-prem.vercel.app/recipes">Browse 88 Recipes</a> &nbsp;|&nbsp;
  👨‍💻 <a href="https://cook-with-prem.vercel.app/about">About Prem Sagar Pandey</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Language-C%2B%2B17-00599C?style=flat-square&logo=cplusplus&logoColor=white" alt="C++17" />
  <img src="https://img.shields.io/badge/Frontend-Vanilla_JS_--_HTML5_--_CSS3-f7df1e?style=flat-square&logo=javascript&logoColor=black" alt="Vanilla JS" />
  <img src="https://img.shields.io/badge/Bundle_Size-%3C_1_MB-brightgreen?style=flat-square" alt="Size" />
  <img src="https://img.shields.io/badge/Platform-Windows_%7C_Linux-blue?style=flat-square&logo=windows&logoColor=white" alt="Platform" />
  <img src="https://img.shields.io/badge/License-MIT-orange?style=flat-square" alt="License" />
</p>

---

## 🌟 Overview

**[Cook With Prem (CookWithPrem)](https://cook-with-prem.vercel.app/)** is the official digital recipe platform created by **Prem Sagar Pandey** (B.Tech CSE, Bhopal, India), built entirely from scratch without bulky frameworks. 

By eliminating large dependencies like `node_modules`, **Cook With Prem delivers a complete 88-recipe culinary platform in under 1 MB**. The frontend relies on semantic HTML5, CSS3, and Vanilla JavaScript (hosted live at **[cook-with-prem.vercel.app](https://cook-with-prem.vercel.app/)**), while the backend is powered by a high-performance, multi-platform C++ HTTP server capable of handling REST APIs, routing, and secure socket connections natively.

---

## ✨ Features

- **Zero-Framework Architecture:** Pure HTML5, CSS3, and ES6+ JavaScript. No npm dependencies or complex build steps.
- **Custom C++ HTTP Web Server:** Multi-platform socket implementation (Winsock2 for Windows, POSIX Sockets for Linux/macOS).
- **Responsive UI:** Clean, modern design featuring dark mode, custom CSS variables, and seamless micro-interactions.
- **Interactive Recipe Catalog:** Real-time filtering and search by category, prep time, and ingredients.
- **Security Built-In:** Defenses against Path Traversal, custom Security Headers, and basic IP Rate Limiting.
- **One-Click Windows Launcher:** A convenient `.vbs` script compiles the server and launches your browser automatically.

---

## 💡 Why a C++ Web Server?

While tools like Node.js or Next.js are industry standards, this project was created to:
1. **Explore Core Networking:** Understand TCP sockets and raw HTTP protocol specifications.
2. **Maximize Efficiency:** Achieve instant startup times and incredibly low memory usage (~2 MB RAM).
3. **Embrace Craftsmanship:** Build an application without relying on black-box abstractions.

---

## 🚀 Quick Start

### Prerequisites
- **Windows:** MinGW (`g++`) or MSVC.
- **Linux/macOS:** `g++` or `clang++`.

### Method 1: One-Click Launch (Windows) 🪟
Simply double-click `Start_CookWithPrem.vbs` to automatically compile the backend, start the server, and open the app at `http://localhost:8080`.

### Method 2: Manual Compilation 💻

**1. Clone the Repository**
```bash
git clone https://github.com/premsagarpandey/CookWithPrem.git
cd CookWithPrem
```

**2. Compile the Backend**
*Windows (MinGW):*
```cmd
cd backend
g++ main.cpp -o cpp_backend.exe -lws2_32
```
*Linux / macOS:*
```bash
cd backend
g++ main.cpp -o cpp_backend -pthread
```

**3. Run the Server**
*Windows:* `cpp_backend.exe`
*Linux / macOS:* `./cpp_backend`

**4. View in Browser**
Navigate to **`http://localhost:8080`**.

---

## 📡 REST API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/recipes` | Retrieves all recipes (ingredients & steps) |
| `GET` | `/api/categories` | Retrieves all available food categories |

---

## 🔒 Security

- **Security Guide:** See [`SECURITY_GUIDE.md`](SECURITY_GUIDE.md) for details on security headers and deployment.

---

## 📖 Live Recipe Categories on Cook With Prem

- [Breakfast (11 Dishes)](https://cook-with-prem.vercel.app/category/breakfast)
- [Lunch & Mains (22 Dishes)](https://cook-with-prem.vercel.app/category/lunch-mains)
- [Rice Dishes (11 Dishes)](https://cook-with-prem.vercel.app/category/rice-dishes)
- [Snacks (11 Dishes)](https://cook-with-prem.vercel.app/category/snacks)
- [Indo-Chinese (11 Dishes)](https://cook-with-prem.vercel.app/category/indo-chinese)
- [Desserts (11 Dishes)](https://cook-with-prem.vercel.app/category/desserts)
- [Beverages (11 Dishes)](https://cook-with-prem.vercel.app/category/beverages)

---

## 👨‍💻 Author & License

Created by **Prem Sagar Pandey** ([@premsagarpandey](https://github.com/premsagarpandey)) — Portfolio: **[premsagarpandey.is-a.dev](https://premsagarpandey.is-a.dev/)** | Official Site: **[Cook With Prem (CookWithPrem)](https://cook-with-prem.vercel.app/)**.

This project is licensed under the **MIT License**.
