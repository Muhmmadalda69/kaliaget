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
        
        # -> Navigate to the admin login page at /admin/login (http://localhost:3100/admin/login).
        await page.goto("http://localhost:3100/admin/login")
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=5000)
        except Exception:
            pass
        
        # -> Fill the 'Email' field with admin@kaliaget.org and the 'Kata Sandi' field with password, then click the 'Masuk' button to sign in.
        # email email field
        elem = page.locator('[id="email"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("admin@kaliaget.org")
        
        # -> Fill the 'Email' field with admin@kaliaget.org and the 'Kata Sandi' field with password, then click the 'Masuk' button to sign in.
        # password password field
        elem = page.locator('[id="password"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("password")
        
        # -> Fill the 'Email' field with admin@kaliaget.org and the 'Kata Sandi' field with password, then click the 'Masuk' button to sign in.
        # Masuk button
        elem = page.get_by_role('button', name='Masuk', exact=True)
        await elem.click(timeout=10000)
        
        # -> Click the 'Hero' button in the left menu to open the Hero section and inspect for an image field with a value.
        # Hero button
        elem = page.get_by_role('button', name='Hero', exact=True)
        await elem.click(timeout=10000)
        
        # -> Click the 'Hapus' button to remove the image from the Image field.
        # Hapus button
        elem = page.get_by_role('button', name='Hapus', exact=True)
        await elem.click(timeout=10000)
        
        # -> Click the 'Simpan' button to save changes and persist the removed image.
        # Simpan button
        elem = page.get_by_role('button', name='Simpan', exact=True)
        await elem.click(timeout=10000)
        
        # --> Assertions to verify final state
        
        # --> Verify the image is removed from the field
        # Assert: The Image field's URL input is empty, confirming the image was removed.
        await expect(page.locator("xpath=/html/body/div[2]/div/section/div/div/div[4]/div/input").nth(0)).to_have_value("", timeout=15000), "The Image field's URL input is empty, confirming the image was removed."
        await asyncio.sleep(5)

    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()

asyncio.run(run_test())
    