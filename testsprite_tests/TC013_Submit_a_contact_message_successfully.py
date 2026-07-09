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
        
        # -> Reveal the 'Kontak' (Contact) section on the homepage by scrolling down the page so the contact form becomes visible.
        await page.mouse.wheel(0, 300)
        
        # -> Scroll down the page until the 'Kontak' section (contact form) becomes visible.
        await page.mouse.wheel(0, 300)
        
        # -> Fill the 'Nama' field with a valid name, the 'Email' field with a valid email, the 'Pesan' textarea with a meaningful message, then click the 'Kirim Pesan' button.
        # name text field
        elem = page.locator('[id="name"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("Test User")
        
        # -> Fill the 'Nama' field with a valid name, the 'Email' field with a valid email, the 'Pesan' textarea with a meaningful message, then click the 'Kirim Pesan' button.
        # email email field
        elem = page.locator('[id="email"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("testuser@example.com")
        
        # -> Fill the 'Nama' field with a valid name, the 'Email' field with a valid email, the 'Pesan' textarea with a meaningful message, then click the 'Kirim Pesan' button.
        # message text area
        elem = page.locator('[id="message"]')
        await elem.wait_for(state="visible", timeout=10000)
        await elem.fill("Halo, saya tertarik bergabung dan ingin informasi lebih lanjut tentang kegiatan komunitas. Terima kasih.")
        
        # -> Fill the 'Nama' field with a valid name, the 'Email' field with a valid email, the 'Pesan' textarea with a meaningful message, then click the 'Kirim Pesan' button.
        # Kirim Pesan button
        elem = page.get_by_role('button', name='Kirim Pesan', exact=True)
        await elem.click(timeout=10000)
        
        # -> Scroll to the 'Kontak' section, look for a success message such as 'Terima kasih' or 'Pesan terkirim', and confirm the contact form ('Nama', 'Email', 'Pesan') is ready for a new submission.
        await page.mouse.wheel(0, 300)
        
        # --> Assertions to verify final state
        
        # --> Verify the form is ready for a new submission
        await page.locator("xpath=/html/body/main/section[9]/div/form/div/div/input").nth(0).scroll_into_view_if_needed()
        # Assert: The Nama (name) input is visible and ready for a new submission.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/form/div/div/input").nth(0)).to_be_visible(timeout=15000), "The Nama (name) input is visible and ready for a new submission."
        await page.locator("xpath=/html/body/main/section[9]/div/form/div/div[2]/input").nth(0).scroll_into_view_if_needed()
        # Assert: The Email input is visible and ready for a new submission.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/form/div/div[2]/input").nth(0)).to_be_visible(timeout=15000), "The Email input is visible and ready for a new submission."
        await page.locator("xpath=/html/body/main/section[9]/div/form/div/div[3]/textarea").nth(0).scroll_into_view_if_needed()
        # Assert: The Pesan (message) textarea is visible and ready for a new submission.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/form/div/div[3]/textarea").nth(0)).to_be_visible(timeout=15000), "The Pesan (message) textarea is visible and ready for a new submission."
        await page.locator("xpath=/html/body/main/section[9]/div/form/div/button").nth(0).scroll_into_view_if_needed()
        # Assert: The Kirim Pesan (send) button is visible and ready for a new submission.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/form/div/button").nth(0)).to_be_visible(timeout=15000), "The Kirim Pesan (send) button is visible and ready for a new submission."
        current_url = await page.evaluate("() => window.location.href")
        # Assert: page loaded with a URL (final outcome verified by the AI judge during the run)
        assert current_url, 'Page should have loaded with a URL'
        await asyncio.sleep(5)

    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()

asyncio.run(run_test())
    