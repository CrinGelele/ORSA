from __future__ import annotations

import random
import string
import time
from pathlib import Path

from docx import Document
from docx.shared import Cm
from PIL import Image, ImageDraw
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


BASE_URL = "http://localhost"
ROOT = Path(__file__).resolve().parents[1]
GUIDE_DIR = ROOT / "docs" / "user-guide"
SCREEN_DIR = GUIDE_DIR / "screenshots"
TMP_UPLOAD_DIR = GUIDE_DIR / "tmp_upload"
DOCX_PATH = GUIDE_DIR / "ORSA_user_guide.docx"


def ensure_dirs() -> None:
    SCREEN_DIR.mkdir(parents=True, exist_ok=True)
    TMP_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def create_demo_images() -> list[Path]:
    files: list[Path] = []
    colors = ["#7C3AED", "#2563EB", "#16A34A", "#DC2626", "#92400E"]
    names = ["u", "g", "r", "i", "z"]
    for idx, (name, color) in enumerate(zip(names, colors), start=1):
        path = TMP_UPLOAD_DIR / f"{name}_demo.png"
        img = Image.new("RGB", (256, 256), color=color)
        draw = ImageDraw.Draw(img)
        draw.rectangle((20, 20, 236, 236), outline="white", width=4)
        draw.text((96, 116), f"{name.upper()}-{idx}", fill="white")
        img.save(path)
        files.append(path)
    return files


def build_docx(shots: list[tuple[str, str]]) -> None:
    doc = Document()
    doc.add_heading("ORSA — руководство пользователя (формат ТЗ/диплома)", level=1)
    doc.add_paragraph(
        "Документ подготовлен в формальном стиле для включения в состав "
        "пояснительной записки/технической документации. "
        "Иллюстрации получены с работающего экземпляра системы."
    )
    doc.add_paragraph(
        "Дата формирования: автоматически при генерации документа.\n"
        "Целевая аудитория: конечные пользователи системы ORSA, преподаватели/эксперты, тестировщики."
    )

    sections = [
        ("Рисунок 1 — Главная страница (гостевой режим)", "home_guest"),
        ("Рисунок 2 — Форма регистрации", "register_form"),
        ("Рисунок 3 — Главная страница после аутентификации", "home_auth"),
        ("Рисунок 4 — Страница проекта (начальное состояние)", "project_empty"),
        ("Рисунок 5 — Страница проекта после загрузки снимков", "project_with_images"),
        ("Рисунок 6 — Результаты вычисления photo-z", "project_results"),
        ("Рисунок 7 — Работа с комментариями", "project_comments"),
        ("Рисунок 8 — Кнопка удаления проекта (доступна владельцу)", "project_delete_button"),
        ("Рисунок 9 — Профиль пользователя", "profile_page"),
        ("Рисунок 10 — Страница входа в админ-панель", "admin_login"),
    ]

    shot_map = {name: path for name, path in shots}

    doc.add_heading("1. Назначение и область применения", level=2)
    doc.add_paragraph(
        "Веб-приложение ORSA предназначено для загрузки астрономических снимков, "
        "расчета фотометрического красного смещения (photo-z), получения оценки расстояния "
        "и совместной работы пользователей над проектами наблюдений."
    )

    doc.add_heading("2. Термины и роли пользователей", level=2)
    doc.add_paragraph(
        "• Гость проекта (read): доступ к просмотру результатов и комментариев.\n"
        "• Владелец проекта (admin): полный доступ к настройкам, снимкам, доступам и удалению проекта.\n"
        "• Администратор системы: доступ к служебной админ-панели по прямой ссылке."
    )

    doc.add_heading("3. Предусловия начала работы", level=2)
    for item in [
        "Система ORSA развернута и доступна по адресу http://localhost.",
        "Пользователь имеет актуальный браузер (Chrome/Edge/Firefox).",
        "Для работы с проектом пользователь зарегистрирован и аутентифицирован.",
    ]:
        doc.add_paragraph(item, style="List Bullet")

    doc.add_heading("4. Основные пользовательские сценарии", level=2)
    scenarios = [
        "4.1 Регистрация и вход пользователя",
        "4.2 Создание проекта и настройка метки",
        "4.3 Загрузка снимков с назначением фильтров",
        "4.4 Запуск вычисления и просмотр результатов",
        "4.5 Работа с комментариями и доступами",
        "4.6 Удаление проекта владельцем",
    ]
    for s in scenarios:
        doc.add_paragraph(s, style="List Number")

    doc.add_heading("5. Иллюстрации пользовательских экранов", level=2)
    for caption, key in sections:
        if key not in shot_map:
            continue
        doc.add_paragraph(caption)
        doc.add_picture(shot_map[key], width=Cm(16.5))

    doc.add_heading("6. Пошаговая инструкция пользователя", level=2)
    steps = [
        "Перейти на главную страницу, зарегистрироваться или войти в существующую учетную запись.",
        "Создать новый проект через кнопку «Новый проект» в боковой панели.",
        "На странице проекта выбрать фильтр и загрузить снимки (поддерживаются изображения и FITS).",
        "Нажать кнопку «Запустить вычисление» и дождаться завершения обработки.",
        "Проверить рассчитанные значения в таблице результатов и при необходимости открыть детальную страницу результата.",
        "Использовать блок комментариев для совместной коммуникации внутри проекта.",
        "При необходимости удалить проект (доступно только владельцу проекта).",
    ]
    for step in steps:
        doc.add_paragraph(step, style="List Number")

    doc.add_heading("7. Ограничения и контроль доступа", level=2)
    doc.add_paragraph(
        "Удаление проекта, управление доступами и изменение критичных параметров "
        "доступны только владельцу проекта. Гостевые пользователи ограничены режимом просмотра."
    )

    doc.add_heading("8. Критерии приемки пользовательского интерфейса", level=2)
    checks = [
        "Пользователь может зарегистрироваться и войти без ошибок валидации при корректных данных.",
        "Проект создается и отображается в боковой панели.",
        "После загрузки снимков запускается расчет и формируется результат.",
        "Комментарии добавляются и отображаются в карточке проекта.",
        "Кнопка удаления проекта отображается только для владельца.",
    ]
    for check in checks:
        doc.add_paragraph(check, style="List Bullet")

    doc.add_heading("9. Примечание по администрированию", level=2)
    doc.add_paragraph(
        "Доступ к административной панели осуществляется исключительно по прямой ссылке `/admin` "
        "и только при наличии учетных данных администратора."
    )

    doc.save(DOCX_PATH)


def main() -> None:
    ensure_dirs()
    uploads = create_demo_images()

    suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=6))
    username = f"guide_{suffix}"
    email = f"{username}@example.com"
    password = "GuidePass123!"
    project_name = f"Demo {suffix}"

    screenshots: list[tuple[str, str]] = []

    def shot(page, name: str) -> None:
        path = SCREEN_DIR / f"{name}.png"
        page.screenshot(path=str(path), full_page=True)
        screenshots.append((name, str(path)))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.goto(f"{BASE_URL}/", wait_until="networkidle")
        shot(page, "home_guest")

        page.goto(f"{BASE_URL}/register", wait_until="networkidle")
        shot(page, "register_form")
        page.locator("#username").fill(username)
        page.locator("#email").fill(email)
        page.locator("#password").fill(password)
        page.locator("#password_confirm").fill(password)
        page.get_by_role("button", name="Зарегистрироваться").click()
        page.wait_for_url(f"{BASE_URL}/", timeout=30000)
        page.wait_for_timeout(1200)
        shot(page, "home_auth")

        page.on("dialog", lambda d: d.accept(project_name))
        page.get_by_role("button", name="Новый проект").click()
        page.wait_for_url("**/projects/*", timeout=30000)
        page.wait_for_timeout(1200)
        shot(page, "project_empty")

        filter_values = page.eval_on_selector_all(
            "#upload-filter option",
            "opts => opts.map(o => o.value).filter(Boolean)",
        )
        upload_input = page.locator('input[type="file"]').first
        for img_path, filter_value in zip(uploads, filter_values[:5]):
            page.select_option("#upload-filter", filter_value)
            upload_input.set_input_files(str(img_path))
            page.wait_for_timeout(900)

        shot(page, "project_with_images")

        page.get_by_role("button", name="Запустить вычисление").click()
        try:
            page.get_by_text("Готово").first.wait_for(timeout=120000)
        except PlaywrightTimeoutError:
            page.wait_for_timeout(5000)
        shot(page, "project_results")

        page.get_by_placeholder("Написать комментарий…").fill(
            "Тестовый комментарий для руководства пользователя."
        )
        page.get_by_role("button", name="Отправить").click()
        page.wait_for_timeout(1200)
        shot(page, "project_comments")
        shot(page, "project_delete_button")

        page.goto(f"{BASE_URL}/profile", wait_until="networkidle")
        page.wait_for_timeout(1000)
        shot(page, "profile_page")

        page.goto(f"{BASE_URL}/admin", wait_until="networkidle")
        page.wait_for_timeout(1000)
        shot(page, "admin_login")

        context.close()
        browser.close()

    build_docx(screenshots)
    print(f"Guide created: {DOCX_PATH}")


if __name__ == "__main__":
    main()
