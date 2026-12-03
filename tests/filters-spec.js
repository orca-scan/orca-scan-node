/* eslint-disable prefer-rest-params */
var proxyquire = require('proxyquire');

describe('Filters', function() {
    var client;
    var mockFetch;
    var OrcaScanNode;

    beforeAll(function() {
        mockFetch = jasmine.createSpy('fetch').and.returnValue(
            Promise.resolve({
                ok: true,
                status: 200,
                headers: { get: function() { return null; } },
                text: function() { return Promise.resolve('{"data": {"_id": "filter1", "name": "Low stock", "conditions": []}}'); }
            })
        );

        OrcaScanNode = proxyquire('../index.js', {
            'node-fetch': mockFetch
        });
    });

    beforeEach(function() {
        mockFetch.calls.reset();
        client = new OrcaScanNode('test-api-key');
    });

    it('should list filters on a sheet', function() {
        return client.filters.list('sheet1').then(function() {
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.orcascan.com/v1/sheets/sheet1/filters',
                jasmine.objectContaining({ method: 'GET' })
            );
        });
    });

    it('should get a single filter', function() {
        return client.filters.get('sheet1', 'filter1').then(function() {
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.orcascan.com/v1/sheets/sheet1/filters/filter1',
                jasmine.objectContaining({ method: 'GET' })
            );
        });
    });

    it('should create a filter with the payload as the body', function() {
        var payload = {
            name: 'Low stock',
            conditions: [
                { field: 'Quantity', condition: 'is less than', value: '5' },
                { field: 'Status', condition: 'equals', value: 'Active' }
            ]
        };
        return client.filters.create('sheet1', payload).then(function(result) {
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.orcascan.com/v1/sheets/sheet1/filters',
                jasmine.objectContaining({ method: 'POST', body: JSON.stringify(payload) })
            );
            expect(result._id).toBe('filter1');
        });
    });

    it('should update a filter with only the changed fields', function() {
        var payload = { name: 'Very low stock' };
        return client.filters.update('sheet1', 'filter1', payload).then(function() {
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.orcascan.com/v1/sheets/sheet1/filters/filter1',
                jasmine.objectContaining({ method: 'PUT', body: JSON.stringify(payload) })
            );
        });
    });

    it('should delete a filter', function() {
        return client.filters.delete('sheet1', 'filter1').then(function() {
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.orcascan.com/v1/sheets/sheet1/filters/filter1',
                jasmine.objectContaining({ method: 'DELETE' })
            );
        });
    });

    it('should url-encode ids', function() {
        return client.filters.get('a/b', 'c:d').then(function() {
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.orcascan.com/v1/sheets/a%2Fb/filters/c%3Ad',
                jasmine.objectContaining({ method: 'GET' })
            );
        });
    });

    // validation

    it('should throw when called without sheetId', function() {
        expect(function() { client.filters.list(); }).toThrowError('sheetId is required and must be a string');
        expect(function() { client.filters.get(); }).toThrowError('sheetId is required and must be a string');
        expect(function() { client.filters.create(); }).toThrowError('sheetId is required and must be a string');
        expect(function() { client.filters.update(); }).toThrowError('sheetId is required and must be a string');
        expect(function() { client.filters.delete(); }).toThrowError('sheetId is required and must be a string');
    });

    it('should throw when get/update/delete called without filterId', function() {
        expect(function() { client.filters.get('sheet1'); }).toThrowError('filterId is required and must be a string');
        expect(function() { client.filters.update('sheet1'); }).toThrowError('filterId is required and must be a string');
        expect(function() { client.filters.delete('sheet1'); }).toThrowError('filterId is required and must be a string');
    });

    it('should throw when creating without a name or conditions', function() {
        expect(function() { client.filters.create('sheet1'); }).toThrowError('payload is required and must be an object');
        expect(function() { client.filters.create('sheet1', {}); }).toThrowError('payload.name is required and must be a string');
        expect(function() { client.filters.create('sheet1', { name: 'x' }); }).toThrowError('payload.conditions is required and must be an array');
        expect(function() { client.filters.create('sheet1', { name: 'x', conditions: {} }); }).toThrowError('payload.conditions is required and must be an array');
    });

    it('should throw when updating without a payload', function() {
        expect(function() { client.filters.update('sheet1', 'filter1'); }).toThrowError('payload is required and must be an object');
    });
});
