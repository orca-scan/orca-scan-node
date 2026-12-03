/* eslint-disable prefer-rest-params */
var fetch = require('node-fetch');

/**
 * Orca Scan node client
 * Simple JavaScript SDK that mirrors the rest api structure using namespaces
 * 
 * @param {string} apiKey - your orca scan api key
 * @param {object} [options] - optional configuration
 * @param {string} [options.endpoint] - override API endpoint defaults to https://api.orcascan.com/v1
 * @param {number} [options.timeoutMs] - request timeout in milliseconds defaults to 30000; rejects the SDK promise if exceeded
 * @param {number} [options.maxRetries] - retries on 429 503 and 5xx defaults to 3
 * @returns {object} instance with settings, sheets, rows, fields, history, users, hooks, triggers and filters namespaces
 * 
 * @description
 * API rate limit: 15 requests per second
 * Automatic retry on 429 (Too Many Requests), 503 (Service Unavailable), and 5xx errors
 * Retry delay respects the Retry-After header
 */
function OrcaScanNode(apiKey, options) {
    
    if (!apiKey) throw new Error('apiKey is required');
    if (typeof apiKey !== 'string') throw new Error('apiKey must be a string');

    options = options || {};

    this.endpoint = options.endpoint || 'https://api.orcascan.com/v1';
    this.timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 30000;
    this.maxRetries = typeof options.maxRetries === 'number' ? options.maxRetries : 3;
    this.defaultHeaders = {
        'Authorization': 'Bearer ' + apiKey,
        'Accept': 'application/json'
    };

    /* ---------------- public namespaces only ---------------- */

    var self = this;

    /**
     * sets additional headers sent with every request from this instance (e.g. x-requested-by)
     * @param {object} headers - header name/value pairs to merge; Authorization cannot be overridden
     * @returns {void}
     */
    self.setHeaders = function (headers) {
        if (!headers || typeof headers !== 'object') throw new Error('headers must be an object');

        Object.keys(headers).forEach(function (headerName) {
            if (headerName.toLowerCase() !== 'authorization') {
                self.defaultHeaders[headerName] = headers[headerName];
            }
        });
    };

    /**
     * checks the api key works and the api is reachable
     * @returns {Promise<object>} promise resolving to result
     *   {boolean} ok - always true, the call rejects if the key or the api is not good
     */
    self.ping = function () {
        return request.call(self, 'GET', '/ping');
    };

    self.settings = {
        /**
         * get sheet settings
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - sheet settings
         *   {boolean} data.allowPublicExport - allow public export
         *   {string} data.publicExportUrl - public export url
         *   {boolean} data.allowPublicEntry - allow public entry
         *   {string} data.publicEntryUrl - public entry url
         *   {boolean} data.allowWebHookIn - allow webhook in
         *   {string} data.webHookInUrl - webhook in url
         *   {string} data.lookupUrl - lookup url
         *   {string} data.validationUrl - validation url
         *   {string} data.webHookOutUrl - webhook out url
         *   {string} data.secret - secret
         *   {string[]} data.dataSourceName - names of other sheets this sheet pulls data from on scan (data sources)
         *   {string} data.itemLinkMode - what happens when an Item Link QR code is scanned: "Do nothing", "Show details", "Collect data" or "Redirect to URL"
         *   {string} data.itemLinkRedirectUrl - Item Link redirect URL
         *   {string[]} data.itemLinkFields - column titles shown when an Item Link is opened
         *   {boolean} data.itemLinkPinProtected - whether opening a "Collect data" Item Link needs the PIN
         *   {string} data.itemLinkPin - Item Link PIN (read-only)
         *   {boolean} data.qrFormPinProtected - whether opening the QR Code Form needs the PIN
         *   {string} data.qrFormPin - QR Code Form PIN (read-only)
         */
        get: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/settings');
        },

        /**
         * update sheet settings
         * @param {string} sheetId - target sheet id
         * @param {object} settings - sheet settings
         * @param {boolean} settings.allowPublicExport - allow public export
         * @param {boolean} settings.allowPublicEntry - allow public entry
         * @param {boolean} settings.allowWebHookIn - allow webhook in
         * @param {string} settings.lookupUrl - lookup url
         * @param {string} settings.validationUrl - validation url
         * @param {string} settings.webHookOutUrl - webhook out url
         * @param {string[]} settings.dataSourceName - names of other sheets to pull data from on scan (data sources). Pass an empty array to clear.
         * @param {string} settings.itemLinkMode - what happens when an Item Link QR code is scanned: "Do nothing", "Show details", "Collect data" or "Redirect to URL"
         * @param {string} settings.itemLinkRedirectUrl - Item Link redirect URL
         * @param {string[]} settings.itemLinkFields - column titles shown when an Item Link is opened. Pass an empty array to clear.
         * @param {boolean} settings.itemLinkPinProtected - require the PIN to open a "Collect data" Item Link
         * @param {boolean} settings.qrFormPinProtected - require the PIN to open the QR Code Form
         * @returns {Promise<object>} promise resolving to result (itemLinkPin and qrFormPin are read-only; the api rejects them)
         */
        update: function (sheetId, settings) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/settings', null, settings);
        },
    }

    /**
     * sheets namespace
     * @returns {object} sheet methods
     */
    self.sheets = {

        /**
         * Get a list of sheets
         * @returns {Promise<object>} Promise resolving to an array of sheet objects, each containing:
         *   {array} data - list of sheet objects
         *   {string} data[]._id - Sheet ID
         *   {string} data[].name - Sheet name
         *   {boolean} data[].isOwner - Indicates if the user is the owner
         *   {boolean} data[].canAdmin - Indicates if the user can administer the sheet
         *   {boolean} data[].canUpdate - Indicates if the user can update the sheet
         *   {boolean} data[].canDelete - Indicates if the user can delete the sheet
         *   {boolean} data[].canExport - Indicates if the user can export the sheet
         */
        list: function () {
            return request.call(self, 'GET', '/sheets');
        },

        /**
         * Create a sheet
         * @param {object} payload - sheet input
         * @param {string} payload.name - sheet name
         * @param {string} [payload.templateName] - optional template name
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - created sheet
         *   {string} data._id - sheet id
         *   {string} data.name - sheet name
         *   {number} data.rows - number of rows
         */
        create: function (payload) {
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.name || typeof payload.name !== 'string') throw new Error('payload.name is required and must be a string');

            return request.call(self, 'POST', '/sheets', null, payload);
        },

        /**
         * clear all rows in a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        clear: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/clear');
        },

        /**
         * rename a sheet
         * @param {string} sheetId - target sheet id
         * @param {object} payload - rename input
         * @param {string} payload.name - new sheet name
         * @param {string} [payload.description] - optional description
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        rename: function (sheetId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.name || typeof payload.name !== 'string') throw new Error('payload.name is required and must be a string');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/rename', null, payload);
        },

        /**
         * delete a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        delete: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId));
        }
    };

    /**
     * rows namespace
     * @returns {object} row methods
     */
    self.rows = {

        /**
         * get all rows in a sheet
         * @param {string} sheetId - target sheet id
         * @param {object} [options] - optional call options
         * @param {boolean} [options.withTitles=false] - if true, returns field titles rather than keys
         * @param {boolean} [options.withTitle=false] - legacy alias for withTitles
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of row objects with arbitrary properties
         */
        list: function (sheetId, options) {
            if (!sheetId || typeof sheetId !== 'string') {
                throw new Error('sheetId is required and must be a string');
            }

            options = options || {};
            var query = {};

            if (useWithTitlesOption(options)) {
                query.withTitles = true;
            }

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/rows', query);
        },

        /**
         * get a single row
         * @param {string} sheetId - target sheet id
         * @param {string} rowId - row id
         * @param {object} [options] - optional call options
         * @param {boolean} [options.withTitles=false] - if true, returns field titles rather than keys
         * @param {boolean} [options.withTitle=false] - legacy alias for withTitles
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - row object with arbitrary properties
         */
        get: function (sheetId, rowId, options) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!rowId || typeof rowId !== 'string') throw new Error('rowId is required and must be a string');

            options = options || {};
            var query = {};

            if (useWithTitlesOption(options)) {
                query.withTitles = true;
            }

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/rows/' + encodeURIComponent(rowId), query);
        },

        /**
         * add one row or many rows
         * @param {string} sheetId - target sheet id
         * @param {object|array} data - row object or array of row objects supports special fields such as photo or attachment as base64
         * @param {object} [options] - optional call options
         * @param {boolean} [options.withTitles=false] - if true, returns field titles rather than keys
         * @param {boolean} [options.withTitle=false] - legacy alias for withTitles
         * @param {boolean} [options.partial=false] - if true, update only changed fields while all other fields remain intact
         * @returns {Promise<object>} promise resolving to result
         *   {object|array} data - created row or list of created rows with server assigned fields
         * 
         * @description
         * Photo fields support: .jpg, .png, .gif, .bmp, .webp, .tiff, .svg
         * Attachment fields support: .doc, .docx, .csv, .txt, .ppt, .pptx, .pdf, .xls, .xlsx, .mp4
         * Files should be provided as base64 strings
         */
        add: function (sheetId, data, options) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (typeof data !== 'object' || data === null) throw new Error('data is required and must be an object or array');

            options = options || {};
            var query = {};

            if (useWithTitlesOption(options)) {
                query.withTitles = true;
            }

            if (options.partial === true) {
                query.partial = true;
            }

            return request.call(self, 'POST', '/sheets/' + encodeURIComponent(sheetId) + '/rows', query, data);
        },

        /**
         * update a single row
         * @param {string} sheetId - target sheet id
         * @param {string} rowId - row id
         * @param {object} data - fields to update
         * @param {object} [options] - optional call options
         * @param {boolean} [options.withTitles=false] - if true, returns field titles rather than keys
         * @param {boolean} [options.withTitle=false] - legacy alias for withTitles
         * @param {boolean} [options.partial=false] - if true, update only changed fields while all other fields remain intact
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - updated row with arbitrary properties
         */
        updateOne: function (sheetId, rowId, data, options) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!rowId || typeof rowId !== 'string') throw new Error('rowId is required and must be a string');
            if (!data || typeof data !== 'object') throw new Error('data is required and must be an object');

            options = options || {};
            var query = {};

            if (useWithTitlesOption(options)) {
                query.withTitles = true;
            }

            if (options.partial === true) {
                query.partial = true;
            }

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/rows/' + encodeURIComponent(rowId), query, data);
        },

        /**
         * update many rows
         * @param {string} sheetId - target sheet id
         * @param {array} rows - array of row objects
         * @param {object} [options] - optional call options
         * @param {boolean} [options.withTitles=false] - if true, returns field titles rather than keys
         * @param {boolean} [options.withTitle=false] - legacy alias for withTitles
         * @param {boolean} [options.partial=false] - if true, update only changed fields while all other fields remain intact
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - updated rows
         */
        updateMany: function (sheetId, rows, options) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!rows || Object.prototype.toString.call(rows) !== '[object Array]') throw new Error('rows is required and must be an array of objects');

            options = options || {};
            var query = {};

            if (useWithTitlesOption(options)) {
                query.withTitles = true;
            }

            if (options.partial === true) {
                query.partial = true;
            }

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/rows', query, rows);
        },

        /**
         * delete a single row
         * @param {string} sheetId - target sheet id
         * @param {string} rowId - row id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        deleteOne: function (sheetId, rowId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!rowId || typeof rowId !== 'string') throw new Error('rowId is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/rows/' + encodeURIComponent(rowId));
        },

        /**
         * delete many rows
         * @param {string} sheetId - target sheet id
         * @param {array} rowIds - array of row id strings
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        deleteMany: function (sheetId, rowIds) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!rowIds || Object.prototype.toString.call(rowIds) !== '[object Array]') throw new Error('rowIds is required and must be an array of strings');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/rows', null, rowIds);
        },

        /**
         * get the total number of rows in a sheet
         *
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {number} count - total number of rows
         *
         * @example
         * // get total number of rows in a sheet
         * orca.rows.count('SHEET_ID')
         *     .then(function (result) {
         *         // result.count contains the total number of rows
         *         console.log('Total rows:', result.count);
         *     })
         *     .catch(function (err) {
         *         // handle error
         *         console.error(err);
         *     });
         */
        count: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/rows/count');
        }
    };

    /**
     * fields namespace
     * @returns {object} field methods
     */
    self.fields = {

        /**
         * Get a list of fields in a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of fields
         *   {string} data[].key - field key
         *   {string} data[].label - field label
         *   {string} data[].type - field type (string, integer, datetime, photo, attachment, uniqueId, barcode, location, signature, checkbox, select, multiselect, number, email, phone, url, date, time)
         *   {boolean} data[].required - is required
         *   {string} data[].placeholder - guidance text when field is empty
         *   {boolean} data[].autofocus - if true, UI auto selects this field first
         *   {boolean} data[].autoselect - if true, existing text is highlighted on focus
         *   {boolean} data[].emptyOnEdit - if true, value is cleared when record edited
         *   {boolean} data[].emptyOnScan - if true, existing value is removed on scan
         *   {boolean} data[].hiddenMobile - if true, field is hidden on mobile
         *   {boolean} data[].hiddenWeb - if true, field is hidden on web
         *   {boolean} data[].readonlyWeb - if true, field is read-only on web
         *   {boolean} data[].readonlyMobile - if true, field is read-only on mobile
         *   {boolean} data[].useInMobileSearch - if true, field is searchable in mobile list
         *   {boolean} data[].useValueInList - if true, field is visible in mobile list
         *   {string} data[].format - field format, e.g. "text", "unique id"
         *   {string} [data[].prefix] - unique id only: text before the generated id
         *   {string} [data[].suffix] - unique id only: text after the generated id
         *   {number} [data[].length] - unique id only: number of generated characters, not counting prefix/suffix
         *   {boolean} data[].allowDuplicates - barcode field only: if true, the same barcode can be in more than one row
         */
        list: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/fields');
        },

        /**
         * Create a new field in a sheet
         * @param {string} sheetId - target sheet id
         * @param {object} payload - field definition
         * @param {string} payload.label - field label (display name)
         * @param {string} payload.format - field format (text, barcode, number, date, date time, time, email, gps location, true/false, currency, drop-down list, formula, signature, unique id, photo, attachment, url, created by, created date, last modified by, last modified date)
         * @param {boolean} [payload.required=false] - is field required
         * @param {string} [payload.placeholder] - guidance text when field is empty
         * @param {boolean} [payload.autofocus=false] - if true, UI auto selects this field first
         * @param {boolean} [payload.autoselect=false] - if true, existing text is highlighted on focus
         * @param {boolean} [payload.emptyOnEdit=false] - if true, value is cleared when record edited
         * @param {boolean} [payload.emptyOnScan=false] - if true, existing value is removed on scan
         * @param {boolean} [payload.hiddenMobile=false] - if true, field is hidden on mobile
         * @param {boolean} [payload.hiddenWeb=false] - if true, field is hidden on web
         * @param {boolean} [payload.readonlyWeb=false] - if true, field is read-only on web
         * @param {boolean} [payload.readonlyMobile=false] - if true, field is read-only on mobile
         * @param {boolean} [payload.useInMobileSearch=true] - if true, field is searchable in mobile list
         * @param {boolean} [payload.useValueInList=true] - if true, field is visible in mobile list
         * @param {string} [payload.prefix] - unique id only: text before the generated id, e.g. "INV-"
         * @param {string} [payload.suffix] - unique id only: text after the generated id
         * @param {number} [payload.length=10] - unique id only: number of generated characters, not counting prefix/suffix
         * @param {number} [payload.index] - if provided, sets the display order of the field
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - created field with all properties
         */
        create: function (sheetId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.label || typeof payload.label !== 'string') throw new Error('payload.label is required and must be a string');
            if (!payload.format || typeof payload.format !== 'string') throw new Error('payload.format is required and must be a string');

            return request.call(self, 'POST', '/sheets/' + encodeURIComponent(sheetId) + '/fields', null, payload);
        },

        /**
         * Update an existing field in a sheet
         * @param {string} sheetId - target sheet id
         * @param {string} fieldKey - field key to update
         * @param {object} payload - field update data
         * @param {string} [payload.label] - new field label
         * @param {string} [payload.format] - new field format
         * @param {boolean} [payload.required] - is field required
         * @param {string} [payload.placeholder] - guidance text when field is empty
         * @param {boolean} [payload.autofocus] - if true, UI auto selects this field first
         * @param {boolean} [payload.autoselect] - if true, existing text is highlighted on focus
         * @param {boolean} [payload.emptyOnEdit] - if true, value is cleared when record edited
         * @param {boolean} [payload.emptyOnScan] - if true, existing value is removed on scan
         * @param {boolean} [payload.hiddenMobile] - if true, field is hidden on mobile
         * @param {boolean} [payload.hiddenWeb] - if true, field is hidden on web
         * @param {boolean} [payload.readonlyWeb] - if true, field is read-only on web
         * @param {boolean} [payload.readonlyMobile] - if true, field is read-only on mobile
         * @param {boolean} [payload.useInMobileSearch] - if true, field is searchable in mobile list
         * @param {boolean} [payload.useValueInList] - if true, field is visible in mobile list
         * @param {string} [payload.prefix] - unique id only: text before the generated id
         * @param {string} [payload.suffix] - unique id only: text after the generated id
         * @param {number} [payload.length] - unique id only: number of generated characters, not counting prefix/suffix
         * @param {boolean} [payload.allowDuplicates] - barcode field only: if true, the same barcode can be in more than one row
         * @param {number} [payload.index] - if provided, sets the display order of the field
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - updated field with all properties
         */
        update: function (sheetId, fieldKey, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!fieldKey || typeof fieldKey !== 'string') throw new Error('fieldKey is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/fields/' + encodeURIComponent(fieldKey), null, payload);
        },

        /**
         * Upsert multiple fields in a sheet - creates a field if it does not exist, otherwise updates it
         * @param {string} sheetId - target sheet id
         * @param {array} fields - array of field definitions
         * @param {string} fields[].label - field label (display name)
         * @param {string} fields[].format - field format (text, barcode, number, date, date time, time, email, gps location, true/false, currency, drop-down list, formula, signature, unique id, photo, attachment, url, created by, created date, last modified by, last modified date)
         * @param {boolean} [fields[].required=false] - is field required
         * @param {string} [fields[].placeholder] - guidance text when field is empty
         * @param {boolean} [fields[].autofocus=false] - if true, UI auto selects this field first
         * @param {boolean} [fields[].autoselect=false] - if true, existing text is highlighted on focus
         * @param {boolean} [fields[].emptyOnEdit=false] - if true, value is cleared when record edited
         * @param {boolean} [fields[].emptyOnScan=false] - if true, existing value is removed on scan
         * @param {boolean} [fields[].hiddenMobile=false] - if true, field is hidden on mobile
         * @param {boolean} [fields[].hiddenWeb=false] - if true, field is hidden on web
         * @param {boolean} [fields[].readonlyWeb=false] - if true, field is read-only on web
         * @param {boolean} [fields[].readonlyMobile=false] - if true, field is read-only on mobile
         * @param {boolean} [fields[].useInMobileSearch=true] - if true, field is searchable in mobile list
         * @param {boolean} [fields[].useValueInList=true] - if true, field is visible in mobile list
         * @param {string} [fields[].prefix] - unique id only: text before the generated id
         * @param {string} [fields[].suffix] - unique id only: text after the generated id
         * @param {number} [fields[].length=10] - unique id only: number of generated characters, not counting prefix/suffix
         * @param {boolean} [fields[].allowDuplicates] - barcode field only: if true, the same barcode can be in more than one row
         * @param {number} [fields[].index] - if provided, sets the display order of the field
         * @returns {Promise<array>} promise resolving to an array of upserted fields with all properties
         */
        upsert: function (sheetId, fields) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!fields || Object.prototype.toString.call(fields) !== '[object Array]') throw new Error('fields is required and must be an array of objects');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/fields', null, fields);
        },

        /**
         * Delete a field from a sheet
         * @param {string} sheetId - target sheet id
         * @param {string} fieldKey - field key to delete
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        delete: function (sheetId, fieldKey) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!fieldKey || typeof fieldKey !== 'string') throw new Error('fieldKey is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/fields/' + encodeURIComponent(fieldKey));
        }
    };

    /**
     * history namespace
     * @returns {object} history methods
     */
    self.history = {

        /**
         * get sheet history
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of history items
         *   {string} data[]._id - history id
         *   {string} data[].barcode - barcode value
         *   {string} data[].name - name value
         *   {number} data[].quantity - quantity value
         *   {string} data[]._change - add update or delete
         *   {string} data[]._changedBy - who changed
         *   {string} data[]._changedOn - iso date string
         *   {string} data[]._changedUsing - client info
         */
        sheet: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/history');
        },

        /**
         * get row history
         * @param {string} sheetId - target sheet id
         * @param {string} rowId - row id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of history items
         *   {string} data[]._id - history id
         *   {string} data[].barcode - barcode value
         *   {string} data[].name - name value
         *   {number} data[].quantity - quantity value
         *   {string} data[]._change - add update or delete
         *   {string} data[]._changedBy - who changed
         *   {string} data[]._changedOn - iso date string
         *   {string} data[]._changedUsing - client info
         */
        row: function (sheetId, rowId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!rowId || typeof rowId !== 'string') throw new Error('rowId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/' + encodeURIComponent(rowId) + '/history');
        }
    };

    /**
     * users namespace
     * @returns {object} user methods
     */
    self.users = {

        /**
         * get users on a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of users
         *   {string} data[]._id - user id
         *   {string} data[].email - user email
         *   {boolean} data[].owner - owner flag
         *   {boolean} data[].canUpdate - can update
         *   {boolean} data[].canDelete - can delete
         *   {boolean} data[].canExport - can export
         *   {boolean} data[].canAdmin - can admin
         */
        list: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/users');
        },

        /**
         * add a user to a sheet
         * @param {string} sheetId - target sheet id
         * @param {object} payload - user input
         * @param {string} payload.email - user email
         * @param {boolean} [payload.canUpdate] - can update
         * @param {boolean} [payload.canDelete] - can delete
         * @param {boolean} [payload.canExport] - can export
         * @param {boolean} [payload.canAdmin] - can admin
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - created user
         *   {string} data._id - user id
         *   {string} data.email - user email
         *   {boolean} data.canUpdate - can update
         *   {boolean} data.canDelete - can delete
         *   {boolean} data.canExport - can export
         *   {boolean} data.canAdmin - can admin
         */
        add: function (sheetId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.email || typeof payload.email !== 'string') throw new Error('payload.email is required and must be a string');

            return request.call(self, 'POST', '/sheets/' + encodeURIComponent(sheetId) + '/users', null, payload);
        },

        /**
         * update a user in a sheet
         * @param {string} sheetId - target sheet id
         * @param {string} userId - user id
         * @param {object} payload - user update input
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - updated user
         *   {string} data._id - user id
         *   {string} data.email - user email
         *   {boolean} data.canUpdate - can update
         *   {boolean} data.canDelete - can delete
         *   {boolean} data.canExport - can export
         *   {boolean} data.canAdmin - can admin
         */
        update: function (sheetId, userId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!userId || typeof userId !== 'string') throw new Error('userId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/users/' + encodeURIComponent(userId), null, payload);
        },

        /**
         * remove a user from a sheet
         * @param {string} sheetId - target sheet id
         * @param {string} userId - user id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        remove: function (sheetId, userId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!userId || typeof userId !== 'string') throw new Error('userId is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/users/' + encodeURIComponent(userId));
        }
    };

    /**
     * hooks namespace
     * @returns {object} hook methods
     */
    self.hooks = {

        /**
         * get supported hook events
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of event names
         */
        events: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/hook-events');
        },

        /**
         * get all hooks on a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of hooks
         *   {string} data[]._id - hook id
         *   {string} data[].eventName - event name
         *   {string} data[].sheetId - sheet id
         *   {string} data[].targetUrl - target url
         */
        list: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/hooks');
        },

        /**
         * get a single hook
         * @param {string} sheetId - target sheet id
         * @param {string} hookId - hook id
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - hook object
         *   {string} data._id - hook id
         *   {string} data.eventName - event name
         *   {string} data.sheetId - sheet id
         *   {string} data.targetUrl - target url
         */
        get: function (sheetId, hookId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!hookId || typeof hookId !== 'string') throw new Error('hookId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/hooks/' + encodeURIComponent(hookId));
        },

        /**
         * create a hook
         * @param {string} sheetId - target sheet id
         * @param {object} payload - hook input
         * @param {string} payload.eventName - event name
         * @param {string} payload.targetUrl - target url
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - created hook
         *   {string} data._id - hook id
         *   {string} data.eventName - event name
         *   {string} data.sheetId - sheet id
         *   {string} data.targetUrl - target url
         */
        create: function (sheetId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.eventName || typeof payload.eventName !== 'string') throw new Error('payload.eventName is required and must be a string');
            if (!payload.targetUrl || typeof payload.targetUrl !== 'string') throw new Error('payload.targetUrl is required and must be a string');

            return request.call(self, 'POST', '/sheets/' + encodeURIComponent(sheetId) + '/hooks', null, payload);
        },

        /**
         * update a hook
         * @param {string} sheetId - target sheet id
         * @param {string} hookId - hook id
         * @param {object} payload - hook update input
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - updated hook
         *   {string} data._id - hook id
         *   {string} data.eventName - event name
         *   {string} data.sheetId - sheet id
         *   {string} data.targetUrl - target url
         */
        update: function (sheetId, hookId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!hookId || typeof hookId !== 'string') throw new Error('hookId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/hooks/' + encodeURIComponent(hookId), null, payload);
        },

        /**
         * delete a hook
         * @param {string} sheetId - target sheet id
         * @param {string} hookId - hook id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        delete: function (sheetId, hookId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!hookId || typeof hookId !== 'string') throw new Error('hookId is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/hooks/' + encodeURIComponent(hookId));
        }
    };

    /**
     * triggers namespace
     *
     * Triggers are per-sheet if-this-then-that rules. Fields are referenced by their
     * column title (e.g. "Quantity"); move row / copy row actions target another sheet
     * by name via toSheet.
     * @returns {object} trigger methods
     */
    self.triggers = {

        /**
         * get all triggers on a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of triggers (each with _id)
         */
        list: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/triggers');
        },

        /**
         * get a single trigger
         * @param {string} sheetId - target sheet id
         * @param {string} triggerId - trigger id
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - trigger object
         */
        get: function (sheetId, triggerId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!triggerId || typeof triggerId !== 'string') throw new Error('triggerId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/triggers/' + encodeURIComponent(triggerId));
        },

        /**
         * create a trigger
         * @param {string} sheetId - target sheet id
         * @param {object} payload - trigger input
         * @param {string} payload.name - trigger name (unique per sheet)
         * @param {string} payload.conditionField - field title to test, or "(Any field)"
         * @param {string} payload.conditionType - e.g. "is less than", "equals", "contains", "is empty"; for date fields "is", "is not", "is before" or "is after" (see README for the full list)
         * @param {string} [payload.conditionValue] - value to compare against; for the date conditions a relative date such as "Today" or "Last month"
         * @param {string} payload.actionType - e.g. "notify me", "move row", "set value", "highlight row" (see README for the full list)
         * @param {string} [payload.actionField] - field title the action targets
         * @param {string} [payload.actionValue] - value for the action
         * @param {string} [payload.notifyMethod] - "email", "in app notification" or "in app dialog"
         * @param {string} [payload.notifyEmails] - comma separated emails for notify me
         * @param {string} [payload.toSheet] - name of the sheet a move/copy row action targets
         * @param {string} [payload.rowColor] - "red", "orange" or "blue"; required for a "highlight row" action
         * @param {boolean} [payload.enabled] - whether the trigger is active
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - created trigger (with _id)
         */
        create: function (sheetId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.name || typeof payload.name !== 'string') throw new Error('payload.name is required and must be a string');
            if (!payload.conditionField || typeof payload.conditionField !== 'string') throw new Error('payload.conditionField is required and must be a string');
            if (!payload.conditionType || typeof payload.conditionType !== 'string') throw new Error('payload.conditionType is required and must be a string');
            if (!payload.actionType || typeof payload.actionType !== 'string') throw new Error('payload.actionType is required and must be a string');

            return request.call(self, 'POST', '/sheets/' + encodeURIComponent(sheetId) + '/triggers', null, payload);
        },

        /**
         * update a trigger (only the fields you provide are changed)
         * @param {string} sheetId - target sheet id
         * @param {string} triggerId - trigger id
         * @param {object} payload - trigger fields to change
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - updated trigger (with _id)
         */
        update: function (sheetId, triggerId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!triggerId || typeof triggerId !== 'string') throw new Error('triggerId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/triggers/' + encodeURIComponent(triggerId), null, payload);
        },

        /**
         * delete a trigger
         * @param {string} sheetId - target sheet id
         * @param {string} triggerId - trigger id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        delete: function (sheetId, triggerId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!triggerId || typeof triggerId !== 'string') throw new Error('triggerId is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/triggers/' + encodeURIComponent(triggerId));
        }
    };

    /**
     * filters namespace: saved views shown in the web app's filter bar
     * @returns {object} filter methods
     */
    self.filters = {

        /**
         * get all filters on a sheet
         * @param {string} sheetId - target sheet id
         * @returns {Promise<object>} promise resolving to result
         *   {array} data - list of filters
         *   {string} data[]._id - filter id
         *   {string} data[].name - filter name
         *   {array} data[].conditions - conditions a row must all meet
         *   {string} data[].conditions[].field - column title
         *   {string} data[].conditions[].condition - comparison, e.g. "is less than"
         *   {string} [data[].conditions[].value] - value compared against (left out for "is empty", "is true" and similar)
         */
        list: function (sheetId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/filters');
        },

        /**
         * get a single filter
         * @param {string} sheetId - target sheet id
         * @param {string} filterId - filter id
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - filter ({ _id, name, conditions })
         */
        get: function (sheetId, filterId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!filterId || typeof filterId !== 'string') throw new Error('filterId is required and must be a string');

            return request.call(self, 'GET', '/sheets/' + encodeURIComponent(sheetId) + '/filters/' + encodeURIComponent(filterId));
        },

        /**
         * create a filter
         * @param {string} sheetId - target sheet id
         * @param {object} payload - filter input
         * @param {string} payload.name - filter name (up to 16 characters, unique per sheet; "All" and "My scans" are reserved)
         * @param {array} payload.conditions - up to 3 conditions a row must all meet
         * @param {string} payload.conditions[].field - column title (or field key)
         * @param {string} payload.conditions[].condition - e.g. "is less than", "equals", "contains", "is empty" (see README for the ones each field type offers)
         * @param {string|number} [payload.conditions[].value] - value to compare against (not needed for "is empty", "is not empty", "is true" or "is false")
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - created filter, as saved (with _id)
         */
        create: function (sheetId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');
            if (!payload.name || typeof payload.name !== 'string') throw new Error('payload.name is required and must be a string');
            if (Object.prototype.toString.call(payload.conditions) !== '[object Array]') throw new Error('payload.conditions is required and must be an array');

            return request.call(self, 'POST', '/sheets/' + encodeURIComponent(sheetId) + '/filters', null, payload);
        },

        /**
         * update a filter (only what you send changes; a new conditions list replaces the old one)
         * @param {string} sheetId - target sheet id
         * @param {string} filterId - filter id
         * @param {object} payload - filter changes
         * @param {string} [payload.name] - new filter name
         * @param {array} [payload.conditions] - new conditions, in the same shape as create
         * @returns {Promise<object>} promise resolving to result
         *   {object} data - updated filter
         */
        update: function (sheetId, filterId, payload) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!filterId || typeof filterId !== 'string') throw new Error('filterId is required and must be a string');
            if (!payload || typeof payload !== 'object') throw new Error('payload is required and must be an object');

            return request.call(self, 'PUT', '/sheets/' + encodeURIComponent(sheetId) + '/filters/' + encodeURIComponent(filterId), null, payload);
        },

        /**
         * delete a filter
         * @param {string} sheetId - target sheet id
         * @param {string} filterId - filter id
         * @returns {Promise<object>} promise resolving to result
         *   {object|null} data - api response or null
         */
        delete: function (sheetId, filterId) {
            if (!sheetId || typeof sheetId !== 'string') throw new Error('sheetId is required and must be a string');
            if (!filterId || typeof filterId !== 'string') throw new Error('filterId is required and must be a string');

            return request.call(self, 'DELETE', '/sheets/' + encodeURIComponent(sheetId) + '/filters/' + encodeURIComponent(filterId));
        }
    };
}

/* --- helpers --- */

/**
 * build a url with optional query
 * @param {string} endpoint - api endpoint
 * @param {string} path - path beginning with slash
 * @param {object} [qs] - query key value pairs
 * @returns {string} full request url
 */
function buildUrl(endpoint, path, qs) {
    var url = endpoint + path;

    if (qs && typeof qs === 'object') {
        var first = true;
        for (var k in qs) {
            if (Object.prototype.hasOwnProperty.call(qs, k)) {
                var v = qs[k];
                if (typeof v !== 'undefined' && v !== null) {
                    url += first ? '?' : '&';
                    url += encodeURIComponent(k) + '=' + encodeURIComponent(String(v));
                    first = false;
                }
            }
        }
    }

    return url;
}

/**
 * normalizes row options to the REST API withTitles query param
 * @param {object} [options] - row call options
 * @returns {boolean} true when titled fields should be returned
 */
function useWithTitlesOption(options) {
    return !!(options && (options.withTitles === true || options.withTitle === true));
}

/**
 * parse response text into json if possible
 * @param {object} res - fetch response
 * @returns {Promise<object|null>} parsed json or null
 */
function parseJson(res) {

    return res.text().then(function (text) {

        if (!text) return null;

        try {
            return JSON.parse(text);
        }
        catch (e) {
            return { raw: text };
        }
    });
}

/**
 * internal request with timeout and basic retry
 * @param {string} method - HTTP method
 * @param {string} path - request path
 * @param {object} [qs] - query params
 * @param {object|array} [body] - JSON body
 * @returns {Promise<object|null>} normalized response data; unwraps { data: ... } responses and returns null for 204
 */
function request(method, path, qs, body) {
    var self = this; // OrcaScanNode instance
    var attempt = 0;

    function makeRequest() {
        var url = buildUrl(self.endpoint, path, qs);
        var opts = {
            method: method,
            headers: Object.assign({}, self.defaultHeaders)
        };

        if (body !== undefined) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body);
        }

        return Promise.race([
            fetch(url, opts),
            new Promise(function (_, reject) {
                setTimeout(function () {
                    reject(new Error('request timeout'));
                }, self.timeoutMs);
            })
        ])
        .then(function (res) {
            if (res.status === 204) return null;

            return parseJson(res).then(function (json) {
                if (res.ok) {
                    return json?.data !== undefined ? json.data : json;
                }

                if (shouldRetry(res.status) && attempt < self.maxRetries) {
                    attempt++;
                    var retryDelay = calculateRetryDelay(res, attempt);
                    return new Promise(function (resolve) {
                        setTimeout(function () {
                            resolve(makeRequest());
                        }, retryDelay);
                    });
                }

                var err = new Error('HTTP ' + res.status);
                err.status = res.status;
                err.body = json;
                throw err;
            });
        });
    }

    return makeRequest();
}

/**
 * Determines if a request should be retried based on status code.
 * @param {number} status - HTTP status code
 * @returns {boolean} true if retryable
 */
function shouldRetry(status) {
    return status === 429 || status === 503 || (status >= 500 && status < 600);
}

/**
 * Calculates retry delay based on response headers or attempt count.
 * @param {object} res - fetch response
 * @param {number} attempt - current retry attempt
 * @returns {number} delay in milliseconds
 */
function calculateRetryDelay(res, attempt) {
    var retryAfter = res.headers?.get('retry-after');
    if (retryAfter) {
        var parsed = parseInt(retryAfter, 10);
        if (!isNaN(parsed)) return parsed * 1000;

        var date = Date.parse(retryAfter);
        if (!isNaN(date)) return Math.max(0, date - Date.now());
    }
    return attempt * 500;
}

module.exports = OrcaScanNode;
