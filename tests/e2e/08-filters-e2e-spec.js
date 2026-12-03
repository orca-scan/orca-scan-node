var setup = require('./setup');

describe('e2e: filters', function () {

    var client = setup.getClient();
    var filterId = null;

    it('should create a filter', async function () {
        var filter = await client.filters.create(setup.getSheetId(), {
            name: 'E2E low stock',
            conditions: [
                { field: 'Quantity', condition: 'is less than', value: '5' },
                { field: 'Name', condition: 'contains', value: 'widget' }
            ]
        });
        expect(filter._id).toBeDefined();
        expect(filter.name).toBe('E2E low stock');
        expect(filter.conditions).toEqual([
            { field: 'Quantity', condition: 'is less than', value: '5' },
            { field: 'Name', condition: 'contains', value: 'widget' }
        ]);

        filterId = filter._id;
    });

    it('should list filters and include the new one', async function () {
        var filters = await client.filters.list(setup.getSheetId());
        expect(Array.isArray(filters)).toBe(true);

        var found = filters.find(function (f) { return f._id === filterId; });
        expect(found).toBeDefined();
    });

    it('should get a filter by id', async function () {
        var filter = await client.filters.get(setup.getSheetId(), filterId);
        expect(filter.name).toBe('E2E low stock');
        expect(filter.conditions.length).toBe(2);
    });

    it('should update a filter', async function () {
        var filter = await client.filters.update(setup.getSheetId(), filterId, {
            name: 'E2E very low',
            conditions: [{ field: 'Quantity', condition: 'is less than', value: '2' }]
        });
        expect(filter.name).toBe('E2E very low');
        expect(filter.conditions).toEqual([{ field: 'Quantity', condition: 'is less than', value: '2' }]);
    });

    it('should reject a condition the field does not offer with the api message', async function () {
        try {
            await client.filters.create(setup.getSheetId(), {
                name: 'E2E rejected',
                conditions: [{ field: 'Quantity', condition: 'contains', value: '5' }]
            });
            fail('expected the filter to be rejected');
        }
        catch (err) {
            expect(err.status).toBe(400);
            expect(err.body.message).toContain('"contains" can\'t be used with field "Quantity"');
        }
    });

    it('should delete a filter', async function () {
        await client.filters.delete(setup.getSheetId(), filterId);

        var filters = await client.filters.list(setup.getSheetId());
        var found = filters.find(function (f) { return f._id === filterId; });
        expect(found).toBeUndefined();
    });
});
