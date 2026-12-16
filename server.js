const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs/promises');
const { db } = require('./db');
const initModels = require('./models/init-models');

const models = initModels(db);
const { Users, Products, Orders, OrderItems } = models;
const app = express();
const imageDirectory = path.join(__dirname, 'images');

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/vendor', express.static(path.join(__dirname, 'node_modules', 'vue', 'dist')));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/images', express.static(imageDirectory));
app.use(session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60, secure: false }
}));

function requireRoles(...roles) {
    return (req, res, next) => {
        if (!req.session.userId || !roles.includes(req.session.role)) {
            return res.status(403).json({ error: 'Недостаточно прав для выполнения операции' });
        }
        next();
    };
}

function handleError(res, error, message) {
    console.error(message, error);
    res.status(500).json({ error: message });
}

async function savePicture(data) {
    if (!data) return null;
    if (!data.startsWith('data:image/')) return data;

    const match = data.match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) throw new Error('Некорректный файл изображения');
    const filename = `product-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
    await fs.writeFile(path.join(imageDirectory, filename), Buffer.from(match[1], 'base64'));
    return `/images/${filename}`;
}

async function removeUnusedPicture(picture, productId) {
    if (!picture || picture === '/images/picture.png') return;
    const filename = path.basename(picture);
    if (filename !== picture.replace(/^\/images\//, '')) return;
    const used = await Products.count({
        where: { picture, ...(productId ? { productId: { [require('sequelize').Op.ne]: productId } } : {}) }
    });
    if (used === 0) {
        await fs.unlink(path.join(imageDirectory, filename)).catch(error => {
            if (error.code !== 'ENOENT') throw error;
        });
    }
}

function productValues(body, picture) {
    return {
        article: body.article,
        name: body.name,
        category: body.category,
        description: body.description,
        manufacturer: body.manufacturer,
        importer: body.importer,
        price: body.price,
        unit: body.unit,
        quantity: body.quantity,
        discount: body.discount,
        picture
    };
}

function validProduct(body) {
    return body.article && body.name && body.category && body.description &&
        body.manufacturer && body.importer && body.unit &&
        Number.isFinite(Number(body.price)) && Number(body.price) >= 0 &&
        Number.isInteger(Number(body.quantity)) && Number(body.quantity) >= 0 &&
        Number.isFinite(Number(body.discount)) && Number(body.discount) >= 0 &&
        Number(body.discount) <= 100;
}

function validOrder(body) {
    return body.article && body.status && body.orderDate && body.receiveDate &&
        body.receiveDate >= body.orderDate;
}

app.get('/api/session', (req, res) => {
    res.json(req.session.userId
        ? { user: { id: req.session.userId, fio: req.session.userFIO, role: req.session.role } }
        : { user: null });
});

app.post('/api/login', async (req, res) => {
    try {
        const { login, password } = req.body;
        if (!login || !password) return res.status(400).json({ error: 'Введите логин и пароль' });
        const user = await Users.findOne({ where: { login, password } });
        if (!user) return res.status(401).json({ error: 'Неверный логин или пароль' });
        req.session.userId = user.userId;
        req.session.userFIO = user.fio;
        req.session.role = user.role;
        res.json({ user: { id: user.userId, fio: user.fio, role: user.role } });
    } catch (error) {
        handleError(res, error, 'Не удалось выполнить вход');
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(error => {
        if (error) return handleError(res, error, 'Не удалось выйти из системы');
        res.json({ ok: true });
    });
});

app.get('/api/products', async (req, res) => {
    try {
        res.json(await Products.findAll({ order: [['productId', 'ASC']] }));
    } catch (error) {
        handleError(res, error, 'Не удалось загрузить товары');
    }
});

app.post('/api/products', requireRoles('Администратор'), async (req, res) => {
    try {
        if (!validProduct(req.body)) return res.status(400).json({ error: 'Проверьте заполнение полей товара' });
        if (await Products.findOne({ where: { article: req.body.article } })) {
            return res.status(409).json({ error: 'Артикул товара уже используется' });
        }
        const picture = await savePicture(req.body.picture);
        const product = await Products.create(productValues(req.body, picture));
        res.status(201).json(product);
    } catch (error) {
        handleError(res, error, 'Не удалось добавить товар');
    }
});

app.put('/api/products/:id', requireRoles('Администратор'), async (req, res) => {
    try {
        if (!validProduct(req.body)) return res.status(400).json({ error: 'Проверьте заполнение полей товара' });
        const product = await Products.findByPk(req.params.id);
        if (!product) return res.status(404).json({ error: 'Товар не найден' });
        const duplicate = await Products.findOne({ where: { article: req.body.article } });
        if (duplicate && duplicate.productId !== product.productId) {
            return res.status(409).json({ error: 'Артикул товара уже используется' });
        }
        const oldPicture = product.picture;
        const picture = req.body.picture && req.body.picture.startsWith('data:image/')
            ? await savePicture(req.body.picture)
            : (req.body.picture || oldPicture);
        await product.update(productValues(req.body, picture));
        if (picture !== oldPicture) await removeUnusedPicture(oldPicture, product.productId);
        res.json(product);
    } catch (error) {
        handleError(res, error, 'Не удалось изменить товар');
    }
});

app.delete('/api/products/:id', requireRoles('Администратор'), async (req, res) => {
    try {
        const product = await Products.findByPk(req.params.id);
        if (!product) return res.status(404).json({ error: 'Товар не найден' });
        if (await OrderItems.count({ where: { productId: product.productId } })) {
            return res.status(409).json({ error: 'Нельзя удалить товар, который входит в заказ' });
        }
        await product.destroy();
        await removeUnusedPicture(product.picture);
        res.json({ ok: true });
    } catch (error) {
        handleError(res, error, 'Не удалось удалить товар');
    }
});

app.get('/api/orders', requireRoles('Менеджер', 'Администратор'), async (req, res) => {
    try {
        res.json(await Orders.findAll({ order: [['orderDate', 'DESC'], ['orderId', 'DESC']] }));
    } catch (error) {
        handleError(res, error, 'Не удалось загрузить заказы');
    }
});

app.post('/api/orders', requireRoles('Администратор'), async (req, res) => {
    try {
        if (!validOrder(req.body)) return res.status(400).json({ error: 'Проверьте даты и поля заказа' });
        if (await Orders.findOne({ where: { article: req.body.article } })) {
            return res.status(409).json({ error: 'Артикул заказа уже используется' });
        }
        res.status(201).json(await Orders.create({
            article: req.body.article,
            status: req.body.status,
            address: req.body.address || null,
            orderDate: req.body.orderDate,
            receiveDate: req.body.receiveDate
        }));
    } catch (error) {
        handleError(res, error, 'Не удалось добавить заказ');
    }
});

app.put('/api/orders/:id', requireRoles('Администратор'), async (req, res) => {
    try {
        if (!validOrder(req.body)) return res.status(400).json({ error: 'Проверьте даты и поля заказа' });
        const order = await Orders.findByPk(req.params.id);
        if (!order) return res.status(404).json({ error: 'Заказ не найден' });
        const duplicate = await Orders.findOne({ where: { article: req.body.article } });
        if (duplicate && duplicate.orderId !== order.orderId) {
            return res.status(409).json({ error: 'Артикул заказа уже используется' });
        }
        await order.update({
            article: req.body.article,
            status: req.body.status,
            address: req.body.address || null,
            orderDate: req.body.orderDate,
            receiveDate: req.body.receiveDate
        });
        res.json(order);
    } catch (error) {
        handleError(res, error, 'Не удалось изменить заказ');
    }
});

app.delete('/api/orders/:id', requireRoles('Администратор'), async (req, res) => {
    try {
        const order = await Orders.findByPk(req.params.id);
        if (!order) return res.status(404).json({ error: 'Заказ не найден' });
        await db.transaction(async transaction => {
            await OrderItems.destroy({ where: { orderId: order.orderId }, transaction });
            await order.destroy({ transaction });
        });
        res.json({ ok: true });
    } catch (error) {
        handleError(res, error, 'Не удалось удалить заказ');
    }
});

app.listen(3000, () => {
    console.log('Server is running on port 3000');
    console.log('http://localhost:3000/');
});
