import asyncio
import re
from playwright import async_api
from playwright.async_api import expect

async def run_test():
    pw = None
    browser = None
    context = None

    try:
        # Start a Playwright session in asynchronous mode
        pw = await async_api.async_playwright().start()

        # Launch a Chromium browser in headless mode with custom arguments
        browser = await pw.chromium.launch(
            headless=True,
            args=[
                "--window-size=1280,720",
                "--disable-dev-shm-usage",
                "--ipc=host",
                "--single-process"
            ],
        )

        # Create a new browser context (like an incognito window)
        context = await browser.new_context()
        # Wider default timeout to match the agent's DOM-stability budget;
        # auto-waiting Playwright APIs (expect, locator.wait_for) inherit this.
        context.set_default_timeout(15000)

        # Open a new page in the browser context
        page = await context.new_page()

        # Interact with the page elements to simulate user flow
        # -> navigate
        await page.goto("http://localhost:3000")
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=5000)
        except Exception:
            pass
        
        # -> Open the admin page at /admin (navigate to http://localhost:3000/admin), then verify the admin login screen is displayed and the CMS dashboard is not visible.
        await page.goto("http://localhost:3000/admin")
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=5000)
        except Exception:
            pass
        
        # --> Assertions to verify final state
        
        # --> Verify the admin login screen is displayed
        # Assert: The URL shows the admin login path (/admin/login).
        await expect(page).to_have_url(re.compile("/admin/login"), timeout=15000), "The URL shows the admin login path (/admin/login)."
        # Assert: The page displays the 'Kaliaget CMS' title.
        await expect(page.locator("xpath=/html/body/main/div/div/span").nth(0)).to_contain_text("Kaliaget CMS", timeout=15000), "The page displays the 'Kaliaget CMS' title."
        await page.locator("xpath=/html/body/main/div/form/div[1]/input").nth(0).scroll_into_view_if_needed()
        # Assert: The email input field is visible.
        await expect(page.locator("xpath=/html/body/main/div/form/div[1]/input").nth(0)).to_be_visible(timeout=15000), "The email input field is visible."
        await page.locator("xpath=/html/body/main/div/form/div[2]/input").nth(0).scroll_into_view_if_needed()
        # Assert: The password input field is visible.
        await expect(page.locator("xpath=/html/body/main/div/form/div[2]/input").nth(0)).to_be_visible(timeout=15000), "The password input field is visible."
        # Assert: The submit button is labeled 'Masuk'.
        await expect(page.locator("xpath=/html/body/main/div/form/button").nth(0)).to_have_text("Masuk", timeout=15000), "The submit button is labeled 'Masuk'."
        
        # --> Verify the protected dashboard is not displayed
        # Assert: The current URL shows the admin login page, not the dashboard.
        await expect(page).to_have_url(re.compile("/admin/login"), timeout=15000), "The current URL shows the admin login page, not the dashboard."
        await page.locator("xpath=/html/body/main/div/form/button").nth(0).scroll_into_view_if_needed()
        # Assert: The admin login button 'Masuk' is visible, confirming the login screen is displayed.
        await expect(page.locator("xpath=/html/body/main/div/form/button").nth(0)).to_be_visible(timeout=15000), "The admin login button 'Masuk' is visible, confirming the login screen is displayed."
        await asyncio.sleep(5)

    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()

asyncio.run(run_test())
    