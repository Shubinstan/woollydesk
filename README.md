# WoollyDesk (macOS Apple Silicon M1 & Windows 11)

Уютная интерактивная овечья ферма на рабочем столе (позади всех открытых окон), воссозданная 1-в-1 по дизайну и функционалу.
Стартовые овечки: **Vitalii** и **Diana**. Поддержка языков: **Системный (по умолчанию)**, **Українська**, **Polski**, **English**, **Русский**.

---

## 1. Как нативно проверить у себя на Windows 11

В папке проекта доступны два режима проверки:

### А. Нативный режим прямо на вашем рабочем столе Windows 11 (поверх обоев, позади всех окон + иконка в системном трее):
```powershell
npm run desktop
```
* Ферма появится прямо на вашем рабочем столе позади открытых окон, а иконки и папки рабочего стола останутся полностью кликабельными.
* В трее (область уведомлений справа внизу у часов) появится значок **WoollyDesk** для паузы, настроек, магазина и выхода.
* При выходе (**Quit WoollyDesk**) ваши исходные обои Windows автоматически возвращаются на место.

### Б. Режим симулятора экрана MacBook (в браузере — с верхним Menu Bar macOS и цветными папками Finder):
```powershell
npm run dev
```
Откройте `http://localhost:5173` — вы увидите, как верхняя строка меню Mac, иконка облачка с солнцем, подвесные звёзды и перекраска папок Finder выглядят на MacBook.

---

## 2. Как собрать нативный `.dmg` / `.app` для MacBook M1 и получить ссылку для жены

1. Создайте новый **Public** репозиторий `woollydesk` в вашем аккаунте GitHub (**`Shubinstan`**): https://github.com/new
2. В настройках репозитория на GitHub откройте **Settings → Pages → Source** и выберите **GitHub Actions**.
3. Выполните в папке `c:\Users\Vitalii\Desktop\woollydesk`:
```powershell
git init
git add .
git commit -m "Initial WoollyDesk release for Mac M1 & Windows"
git branch -M main
git remote add origin https://github.com/Shubinstan/woollydesk.git
git push -u origin main
```
4. Через ~2 минуты GitHub Actions на сервере `macos-14` (Apple Silicon M1) автоматически соберёт нативный `WoollyDesk.app` и `WoollyDesk.dmg` и опубликует готовую красивую страницу установки по ссылке:
   **`https://shubinstan.github.io/woollydesk/`** — просто отправьте эту ссылку жене!
