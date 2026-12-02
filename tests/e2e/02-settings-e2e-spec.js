var setup = require('./setup');

describe('e2e: settings', function () {

    var client = setup.getClient();

    it('should get sheet settings', async function () {
        var settings = await client.settings.get(setup.getSheetId());
        expect(settings).toBeDefined();
        expect(typeof settings).toBe('object');
    });

    it('should update and read back a setting', async function () {
        await client.settings.update(setup.getSheetId(), { allowPublicExport: true });

        var settings = await client.settings.get(setup.getSheetId());
        expect(settings.allowPublicExport).toBe(true);

        // reset it
        await client.settings.update(setup.getSheetId(), { allowPublicExport: false });
    });

    it('should update and read back the Item Link and QR Code Form settings', async function () {
        await client.settings.update(setup.getSheetId(), {
            itemLinkMode: 'Redirect to URL',
            itemLinkFields: ['Name'],
            itemLinkRedirectUrl: 'https://example.com/item',
            itemLinkPinProtected: true,
            qrFormPinProtected: true
        });

        var settings = await client.settings.get(setup.getSheetId());
        expect(settings.itemLinkMode).toBe('Redirect to URL');
        expect(settings.itemLinkFields).toEqual(['Name']);
        expect(settings.itemLinkRedirectUrl).toBe('https://example.com/item');
        expect(settings.itemLinkPinProtected).toBe(true);
        expect(settings.qrFormPinProtected).toBe(true);
        expect(settings.itemLinkPin).toMatch(/^\d{4}$/);
        expect(settings.qrFormPin).toMatch(/^\d{4}$/);

        // reset them
        await client.settings.update(setup.getSheetId(), {
            itemLinkMode: 'Do nothing',
            itemLinkFields: [],
            itemLinkRedirectUrl: '',
            itemLinkPinProtected: false,
            qrFormPinProtected: false
        });
    });

    it('should not be able to change the Item Link PIN', async function () {
        try {
            await client.settings.update(setup.getSheetId(), { itemLinkPin: '1234' });
            fail('expected the PIN change to be rejected');
        }
        catch (err) {
            expect(err.status).toBe(400);
            expect(err.body.message).toBe('Unexpected property found');
        }
    });
});
