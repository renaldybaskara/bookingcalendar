const express = require('express');
const cors = require('cors');
const container = require('../container');
const eventRoutes = require('./routes/eventRoutes');
const feedRoutes = require('./routes/feedRoutes');
const errorHandler = require('./middleware/errorHandler');

const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/static', express.static(path.join(__dirname, '../../public')));

app.use('/api/events', eventRoutes(container.useCases));
app.use('/api/feeds', feedRoutes(container.useCases));

app.use(errorHandler);

module.exports = app;
