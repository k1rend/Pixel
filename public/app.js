const { createApp } = Vue;

createApp({
    data() {
        return {
            view: 'login',
            user: null,
            credentials: { login: '', password: '' },
            products: [],
            orders: [],
            search: '',
            sort: '',
            discount: 'all',
            productDialog: false,
            orderDialog: false,
            productForm: {},
            orderForm: {},
            loading: false,
            error: ''
        };
    },
    computed: {
        isAdmin() {
            return this.user && this.user.role === 'Администратор';
        },
        isStaff() {
            return this.user && ['Администратор', 'Менеджер'].includes(this.user.role);
        },
        filteredProducts() {
            let list = this.products.filter(product => {
                const discount = Number(product.discount) || 0;
                return this.discount === 'all' ||
                    (this.discount === '0-10' && discount < 10) ||
                    (this.discount === '10-20' && discount >= 10 && discount < 20) ||
                    (this.discount === '20+' && discount >= 20);
            });
            const tokens = this.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
            if (tokens.length) {
                list = list.filter(product => {
                    const text = [
                        product.article, product.name, product.category, product.description,
                        product.manufacturer, product.importer, product.unit
                    ].join(' ').toLowerCase();
                    return tokens.every(token => text.includes(token));
                });
            }
            if (this.sort) {
                const [field, direction] = this.sort.split('-');
                list = [...list].sort((a, b) => direction === 'asc'
                    ? Number(a[field]) - Number(b[field])
                    : Number(b[field]) - Number(a[field]));
            }
            return list;
        },
        categoryOptions() {
            return [...new Set(this.products.map(item => item.category).concat(this.productForm.category || []))].filter(Boolean);
        },
        importerOptions() {
            return [...new Set(this.products.map(item => item.importer).concat(this.productForm.importer || []))].filter(Boolean);
        },
        orderStatuses() {
            return [...new Set(['Новый', 'В обработке', 'Завершен', 'Отменен', ...this.orders.map(order => order.status), this.orderForm.status])].filter(Boolean);
        }
    },
    async mounted() {
        try {
            const data = await this.request('/api/session');
            if (data.user) {
                this.user = data.user;
                this.view = 'catalog';
                await this.loadProducts();
            }
        } catch (error) {
            this.error = error.message;
        }
    },
    methods: {
        async request(url, options = {}) {
            const response = await fetch(url, {
                credentials: 'include',
                ...options,
                headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || `Ошибка ${response.status}`);
            return data;
        },
        async login() {
            this.error = '';
            try {
                const data = await this.request('/api/login', {
                    method: 'POST',
                    body: JSON.stringify(this.credentials)
                });
                this.user = data.user;
                this.view = 'catalog';
                await this.loadProducts();
                this.documentTitle();
            } catch (error) {
                this.error = error.message;
            }
        },
        async continueAsGuest() {
            this.user = null;
            this.view = 'catalog';
            this.error = '';
            await this.loadProducts();
            this.documentTitle();
        },
        async logout() {
            try {
                await this.request('/api/logout', { method: 'POST' });
                this.user = null;
                this.view = 'login';
                this.credentials.password = '';
                this.error = '';
                this.documentTitle();
            } catch (error) {
                this.error = error.message;
            }
        },
        showLogin() {
            this.view = 'login';
            this.documentTitle();
        },
        documentTitle() {
            document.title = `${this.view === 'orders' ? 'Заказы' : this.view === 'catalog' ? 'Каталог' : 'Вход'} — Pixel`;
        },
        async loadProducts() {
            this.loading = true;
            try {
                this.products = await this.request('/api/products');
            } catch (error) {
                this.error = error.message;
            } finally {
                this.loading = false;
            }
        },
        imageUrl(picture) {
            if (!picture) return '/images/picture.png';
            if (picture.startsWith('data:image/')) return picture;
            if (picture.startsWith('/')) return picture;
            return `/images/${picture.replace(/^.*[\\/]/, '')}`;
        },
        money(value) {
            return Number(value).toFixed(2);
        },
        openOrders() {
            this.view = 'orders';
            this.documentTitle();
            this.loadOrders();
        },
        async loadOrders() {
            this.loading = true;
            this.error = '';
            try {
                this.orders = await this.request('/api/orders');
            } catch (error) {
                this.error = error.message;
            } finally {
                this.loading = false;
            }
        },
        openProduct(product) {
            this.error = '';
            this.productForm = product
                ? { ...product, price: Number(product.price), quantity: Number(product.quantity), discount: Number(product.discount) }
                : { article: '', name: '', category: this.categoryOptions[0] || '', description: '', manufacturer: '',
                    importer: this.importerOptions[0] || '', price: 0, unit: '', quantity: 0, discount: 0, picture: '' };
            this.productDialog = true;
        },
        async selectPicture(event) {
            const file = event.target.files[0];
            if (!file) return;
            if (!file.type.startsWith('image/')) {
                this.error = 'Выберите файл изображения';
                event.target.value = '';
                return;
            }
            const url = URL.createObjectURL(file);
            try {
                const image = new Image();
                image.src = url;
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = () => reject(new Error('Не удалось прочитать изображение'));
                });
                const scale = Math.min(1, 300 / image.width, 200 / image.height);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);
                canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                this.productForm.picture = canvas.toDataURL('image/jpeg', 0.9);
                this.error = '';
            } catch (error) {
                this.error = error.message;
            } finally {
                URL.revokeObjectURL(url);
            }
        },
        async saveProduct() {
            this.error = '';
            const editing = Boolean(this.productForm.productId);
            try {
                await this.request(editing ? `/api/products/${this.productForm.productId}` : '/api/products', {
                    method: editing ? 'PUT' : 'POST',
                    body: JSON.stringify(this.productForm)
                });
                this.productDialog = false;
                await this.loadProducts();
            } catch (error) {
                this.error = error.message;
            }
        },
        async deleteProduct(product) {
            if (!confirm(`Удалить товар «${product.name}»? Это действие нельзя отменить.`)) return;
            try {
                await this.request(`/api/products/${product.productId}`, { method: 'DELETE' });
                this.productDialog = false;
                await this.loadProducts();
            } catch (error) {
                this.error = error.message;
            }
        },
        openOrder(order) {
            this.error = '';
            this.orderForm = order
                ? { ...order }
                : { article: '', status: 'Новый', address: '', orderDate: '', receiveDate: '' };
            this.orderDialog = true;
        },
        async saveOrder() {
            this.error = '';
            const editing = Boolean(this.orderForm.orderId);
            try {
                await this.request(editing ? `/api/orders/${this.orderForm.orderId}` : '/api/orders', {
                    method: editing ? 'PUT' : 'POST',
                    body: JSON.stringify(this.orderForm)
                });
                this.orderDialog = false;
                await this.loadOrders();
            } catch (error) {
                this.error = error.message;
            }
        },
        async deleteOrder(order) {
            if (!confirm(`Удалить заказ «${order.article}»? Это действие нельзя отменить.`)) return;
            try {
                await this.request(`/api/orders/${order.orderId}`, { method: 'DELETE' });
                await this.loadOrders();
            } catch (error) {
                this.error = error.message;
            }
        }
    }
}).mount('#app');
