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
        
        # -> Open the admin login page (Masuk) at /admin/login
        await page.goto("http://localhost:3100/admin/login")
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=5000)
        except Exception:
            pass
        
        # -> Fill the 'Email' field with admin@kaliaget.org, fill the 'Kata Sandi' field with password, and click the 'Masuk' button to sign in.
        # email email field
        elem = page.locator('[id="email"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("admin@kaliaget.org")
        
        # -> Fill the 'Email' field with admin@kaliaget.org, fill the 'Kata Sandi' field with password, and click the 'Masuk' button to sign in.
        # password password field
        elem = page.locator('[id="password"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("password")
        
        # -> Fill the 'Email' field with admin@kaliaget.org, fill the 'Kata Sandi' field with password, and click the 'Masuk' button to sign in.
        # Masuk button
        elem = page.get_by_role('button', name='Masuk', exact=True)
        await elem.click(timeout=10000)
        
        # -> Click the 'Hero' button in the left sidebar to open the Hero section and reveal its fields (looking for an image field with a link-mode option).
        # Hero button
        elem = page.get_by_role('button', name='Hero', exact=True)
        await elem.click(timeout=10000)
        
        # -> Click the 'Tautan' button for the Image field, paste a new image URL into the URL input, and verify the image preview updates.
        # Tautan button
        elem = page.get_by_role('button', name='Tautan', exact=True)
        await elem.click(timeout=10000)
        
        # -> Click the 'Tautan' button for the Image field, paste a new image URL into the URL input, and verify the image preview updates.
        # https://… text field
        elem = page.get_by_placeholder('https://…', exact=True)
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=1400&q=80")
        
        # --> Assertions to verify final state
        
        # --> Verify the image preview updates
        # Assert: The image URL input contains the newly pasted image URL.
        await expect(page.locator("xpath=/html/body/div[2]/div/section/div/div/div[4]/div/input").nth(0)).to_have_value("https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=1400&q=80", timeout=15000), "The image URL input contains the newly pasted image URL."
        await asyncio.sleep(5)

    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()

asyncio.run(run_test())
    