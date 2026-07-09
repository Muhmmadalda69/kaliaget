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
        
        # -> Scroll down the homepage to reveal more CMS-driven sections and look for the 'Tentang Kami' and 'Kontak' headings.
        await page.mouse.wheel(0, 300)
        
        # -> Scroll down the homepage to reveal more CMS-driven sections and look for the 'Tentang Kami' and 'Kontak' headings.
        await page.mouse.wheel(0, 300)
        
        # -> Scroll to the bottom of the homepage to reveal lower sections and then check for the 'Kontak' heading and footer content.
        await page.mouse.wheel(0, 300)
        
        # -> Scroll to the bottom of the homepage and reveal the footer so the 'Kontak' heading and footer content can be verified.
        await page.mouse.wheel(0, 300)
        
        # --> Assertions to verify final state
        
        # --> Verify the main homepage sections are displayed
        await page.locator("xpath=/html/body/main/section[8]/div/div/a").nth(0).scroll_into_view_if_needed()
        # Assert: The 'Hubungi Kami' link is visible on the homepage.
        await expect(page.locator("xpath=/html/body/main/section[8]/div/div/a").nth(0)).to_be_visible(timeout=15000), "The 'Hubungi Kami' link is visible on the homepage."
        await page.locator("xpath=/html/body/main/section[9]/div/div/span").nth(0).scroll_into_view_if_needed()
        # Assert: The 'Kontak' heading is visible on the homepage.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/span").nth(0)).to_be_visible(timeout=15000), "The 'Kontak' heading is visible on the homepage."
        await page.locator("xpath=/html/body/main/section[9]/div/form").nth(0).scroll_into_view_if_needed()
        # Assert: The contact form with fields is present on the homepage.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/form").nth(0)).to_be_visible(timeout=15000), "The contact form with fields is present on the homepage."
        await page.locator("xpath=/html/body/main/section[9]/div/div/ul/li[2]/a").nth(0).scroll_into_view_if_needed()
        # Assert: The contact email link 'halo@kaliaget.org' is visible.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/ul/li[2]/a").nth(0)).to_be_visible(timeout=15000), "The contact email link 'halo@kaliaget.org' is visible."
        await page.locator("xpath=/html/body/main/section[9]/div/div/ul/li[3]/a").nth(0).scroll_into_view_if_needed()
        # Assert: The contact phone link '+62 812-0000-0000' is visible.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/ul/li[3]/a").nth(0)).to_be_visible(timeout=15000), "The contact phone link '+62 812-0000-0000' is visible."
        await page.locator("xpath=/html/body/main/section[9]/div/div/div/a[1]").nth(0).scroll_into_view_if_needed()
        # Assert: The Instagram social link icon is present in the contact section.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/div/a[1]").nth(0)).to_be_visible(timeout=15000), "The Instagram social link icon is present in the contact section."
        await page.locator("xpath=/html/body/main/section[9]/div/div/div/a[2]").nth(0).scroll_into_view_if_needed()
        # Assert: The Facebook social link icon is present in the contact section.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/div/a[2]").nth(0)).to_be_visible(timeout=15000), "The Facebook social link icon is present in the contact section."
        await page.locator("xpath=/html/body/main/section[9]/div/div/div/a[3]").nth(0).scroll_into_view_if_needed()
        # Assert: The YouTube social link icon is present in the contact section.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/div/a[3]").nth(0)).to_be_visible(timeout=15000), "The YouTube social link icon is present in the contact section."
        
        # --> Verify the footer content is displayed
        await page.locator("xpath=/html/body/footer/div/div[1]/div[1]/div/span[1]").nth(0).scroll_into_view_if_needed()
        # Assert: Footer area is visible.
        await expect(page.locator("xpath=/html/body/footer/div/div[1]/div[1]/div/span[1]").nth(0)).to_be_visible(timeout=15000), "Footer area is visible."
        # Assert: Contact email 'halo@kaliaget.org' is visible.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/ul/li[2]/a").nth(0)).to_have_text("halo@kaliaget.org", timeout=15000), "Contact email 'halo@kaliaget.org' is visible."
        # Assert: Contact phone '+62 812-0000-0000' is visible.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/ul/li[3]/a").nth(0)).to_have_text("+62 812-0000-0000", timeout=15000), "Contact phone '+62 812-0000-0000' is visible."
        await page.locator("xpath=/html/body/main/section[9]/div/div/div/a[1]").nth(0).scroll_into_view_if_needed()
        # Assert: Instagram social link is present.
        await expect(page.locator("xpath=/html/body/main/section[9]/div/div/div/a[1]").nth(0)).to_be_visible(timeout=15000), "Instagram social link is present."
        await asyncio.sleep(5)

    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()

asyncio.run(run_test())
    