import { test, expect } from '@playwright/test';

test.describe('CloudUniverse 3D — Core Interactive Learning Lab E2E', () => {
  test('switches across all 6 cloud platforms, renders 3D canvas, and selects & rotates models', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('top-navbar')).toBeVisible();
    await expect(page.getByTestId('viewport-3d')).toBeVisible();
    await expect(page.getByTestId('three-canvas-container')).toBeVisible();

    // Switch across all 6 platforms
    const platforms = ['azure', 'gcp', 'oci', 'kubernetes', 'multi-cloud', 'aws'] as const;
    for (const p of platforms) {
      await page.getByTestId(`platform-btn-${p}`).click();
      await expect(page.getByTestId(`platform-btn-${p}`)).toHaveClass(/active/);
    }

    // Select a specific AWS service from the service tree and verify Right Inspector updates
    await page.getByTestId('service-item-aws-ec2').click();
    await expect(page.getByTestId('inspector-service-title')).toContainText(/EC2/i);

    // Verify Terraform / CLI code tab renders substantive fictional code
    await page.getByTestId('right-tab-code').click();
    await expect(page.getByTestId('right-panel')).toContainText(/resource\s+"aws_/i);

    // Rotate 3D scene via pointer drag on canvas & switch camera view presets
    const canvasBox = await page.getByTestId('three-canvas-container').boundingBox();
    expect(canvasBox).not.toBeNull();
    if (canvasBox) {
      const cx = canvasBox.x + canvasBox.width / 2;
      const cy = canvasBox.y + canvasBox.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 120, cy - 40, { steps: 6 });
      await page.mouse.up();
    }

    await page.getByTestId('view-top-btn').click();
    await page.getByTestId('view-front-btn').click();
    await page.getByTestId('view-side-btn').click();
    await page.getByTestId('view-iso-btn').click();

    // Drag left and right panel splitters to verify resizable panels
    const leftPanelBefore = await page.getByTestId('left-panel').boundingBox();
    const leftResizer = await page.getByTestId('left-panel-resizer').boundingBox();
    expect(leftPanelBefore).not.toBeNull();
    expect(leftResizer).not.toBeNull();
    if (leftPanelBefore && leftResizer) {
      await page.mouse.move(leftResizer.x + leftResizer.width / 2, leftResizer.y + 120);
      await page.mouse.down();
      await page.mouse.move(leftResizer.x + 80, leftResizer.y + 120, { steps: 5 });
      await page.mouse.up();
      const leftPanelAfter = await page.getByTestId('left-panel').boundingBox();
      expect(leftPanelAfter!.width).toBeGreaterThan(leftPanelBefore.width + 40);
    }

    const rightPanelBefore = await page.getByTestId('right-panel').boundingBox();
    const rightResizer = await page.getByTestId('right-panel-resizer').boundingBox();
    expect(rightPanelBefore).not.toBeNull();
    expect(rightResizer).not.toBeNull();
    if (rightPanelBefore && rightResizer) {
      await page.mouse.move(rightResizer.x + rightResizer.width / 2, rightResizer.y + 120);
      await page.mouse.down();
      await page.mouse.move(rightResizer.x - 80, rightResizer.y + 120, { steps: 5 });
      await page.mouse.up();
      const rightPanelAfter = await page.getByTestId('right-panel').boundingBox();
      expect(rightPanelAfter!.width).toBeGreaterThan(rightPanelBefore.width + 40);
    }

    expect(pageErrors).toEqual([]);
  });

  test('supports layered architecture display, exploded view, and opacity adjustment', async ({
    page,
  }) => {
    await page.goto('/');

    // Open Left Layers/OSI tab
    await page.getByTestId('left-tab-layers').click();
    await expect(page.getByTestId('dimension-select')).toBeVisible();

    // Toggle Network Layer (Layer 5) filter
    await page.getByTestId('layer-filter-5').locator('.cu-layer-main').click();
    await expect(page.getByTestId('layer-filter-5')).toHaveClass(/active/);

    // Switch observation dimension to OSI 7-Layer & back
    await page.getByTestId('dimension-select').selectOption('osi-7');
    await expect(page.getByTestId('left-panel')).toContainText('L7');
    await page.getByTestId('dimension-select').selectOption('cloud-layers');

    // Toggle Exploded View & adjust layer spacing slider
    await page.getByTestId('exploded-view-btn').click();
    await expect(page.getByTestId('exploded-view-btn')).toHaveClass(/active/);
    await expect(page.getByTestId('layer-spacing-slider')).toBeVisible();

    // Adjust global opacity slider
    const opacitySlider = page.getByTestId('global-opacity-slider');
    await opacitySlider.fill('0.55');
    await opacitySlider.dispatchEvent('input');
    await expect(page.getByTestId('viewport-3d')).toContainText('55%');

    // Reset scene restores defaults
    await page.getByTestId('reset-scene-btn').click();
    await expect(page.getByTestId('exploded-view-btn')).not.toHaveClass(/active/);
  });

  test('runs Web Speech narration controls with live subtitle sync', async ({ page }) => {
    await page.goto('/');

    // Switch Right Inspector to Speech tab
    await page.getByTestId('right-tab-speech').click();
    await expect(page.getByTestId('speech-panel')).toBeVisible();

    // Start single-resource narration (uses Web Speech or automatic text fallback in headless Chromium)
    await page.getByTestId('speech-single-btn').click();
    await expect(page.getByTestId('subtitle-bar')).toBeVisible();
    await expect(page.getByTestId('left-now-speaking')).toBeVisible();
    await expect(page.getByTestId('service-speaking-badge')).toBeVisible();
    await expect(page.getByTestId('node-3d-speaking-badge')).toBeVisible();

    // Pause, resume, and stop narration cleanly
    if (await page.getByTestId('speech-pause-btn').isVisible()) {
      await page.getByTestId('speech-pause-btn').click();
      await expect(page.getByTestId('speech-resume-btn')).toBeVisible();
      await page.getByTestId('speech-resume-btn').click();
    }
    await page.getByTestId('speech-stop-btn').click();
  });

  test('executes simulation, injects fault, diagnoses failure, and verifies recovery', async ({
    page,
  }) => {
    await page.goto('/');

    // Step & run default Scenario #1 (EC2 Internet Access) under healthy defaults
    await page.getByTestId('sim-step-btn').click();
    await page.getByTestId('dock-tab-logs').click();
    await expect(page.getByTestId('sim-log-console')).toContainText(/INFO|SUCCESS/i);

    await page.getByTestId('dock-tab-network').click();
    await expect(page.getByTestId('sim-network-console')).toContainText(/sim/i);

    // Return to Fault & Config tab, inject "Delete Default IGW Route" fault
    await page.getByTestId('dock-tab-fault').click();
    await page.getByTestId('fault-preset-f-01-del-route').click();

    // Step through until failure triggers
    for (let i = 0; i < 4; i++) {
      const stateText = await page.getByTestId('sim-play-state').innerText();
      if (stateText.includes('FAILED')) break;
      await page.getByTestId('sim-step-btn').click();
    }
    await expect(page.getByTestId('sim-play-state')).toContainText('FAILED');
    await expect(page.getByTestId('fault-diagnosis-card')).toHaveClass(/err/);

    // Click "Apply Fix & Re-Run Verification" and verify recovery to COMPLETED
    await page.getByTestId('apply-fix-rerun-btn').click();
    await expect(page.getByTestId('sim-play-state')).toContainText('COMPLETED', {
      timeout: 12_000,
    });
  });
});
