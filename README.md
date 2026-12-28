# 公安学考研做题软件

为公安学（0306）考研准备的每日做题网页应用：621 法学基础（二）+ 821 公安学基础理论和管理学。

## 功能
- 每日一套：名词解释、简答、论述、刑法案例，按科目与章节推进
- 闭卷作答、计时，提交后对照参考答案与关键词自评（掌握 / 模糊 / 不会）
- 错题本自动收集“模糊/不会”的题，可导出文本
- 做题记录保存在浏览器 localStorage
- 可导入新的题库 JSON

## 题库格式
题库在 `data/questions.json`，结构为 `{ "sets": [ { id, day, date, scope, questions: [ { id, subject, type, points, prompt, answer, keywords } ] } ] }`。
每天往 `sets` 里追加一套即可，页面会自动列出。

## 本地运行
在项目目录执行 `python3 -m http.server 8000`，打开 http://localhost:8000 。
（直接双击 index.html 时浏览器可能拦截读取题库 JSON，请用本地服务器或导入功能。）

## 部署到 GitHub Pages
在仓库 Settings → Pages 里把 Source 选为 Deploy from a branch，Branch 选 main、目录选 / (root)，保存后即可发布；之后每次推送自动更新。
