
-- USERS
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    google_id VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    image_url TEXT,
    role VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CATEGORIES
CREATE TABLE categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    image_url TEXT NOT NULL,
    public_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRODUCTS
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    condition VARCHAR(20) NOT NULL DEFAULT 'new'
        CHECK (condition IN ('new', 'used')),
    category_id BIGINT NOT NULL REFERENCES categories(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRODUCT IMAGES
CREATE TABLE product_images (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL
        REFERENCES products(id) ON DELETE CASCADE,
    public_id TEXT NOT NULL,
    image_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- CART ITEMS
CREATE TABLE cart_items (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL
        REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    UNIQUE (user_id, product_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ORDERS

-- ORDERS (Pay-First Schema)
CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    total_amount NUMERIC(12, 2) NOT NULL
        CHECK (total_amount >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN (
            'pending', 'confirmed', 'shipped',
            'delivered', 'cancelled'
        )),
    shipping_address TEXT NOT NULL,
    shipping_phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    payment_method VARCHAR(20) NOT NULL
        CHECK (payment_method IN ('cbe', 'telebirr')),
    payment_reference TEXT NOT NULL UNIQUE,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
    verified_amount NUMERIC(12, 2) CHECK (verified_amount >= 0)
);

-- ORDER ITEMS
CREATE TABLE order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0)
);
-- CUSTOM DESIGN REQUESTS (Quote / Call-First Workflow)
CREATE TABLE custom_orders (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, 
    
    -- Customer contact info (Mandatory for callback)
    customer_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    telegram_username VARCHAR(100), 
    -- Design details
    description TEXT,
    reference_image_url TEXT NOT NULL,
    reference_public_id TEXT NOT NULL,
    
    -- Workflow & Pricing (Filled in after you call them)
    status VARCHAR(30) NOT NULL DEFAULT 'new_request'
        CHECK (status IN (
            'new_request',      -- Just submitted, waiting for your call
            'called_quoted',    -- You called and gave them a price
            'confirmed_paid',   -- Customer agreed and paid
            'in_production',    -- Making the product
            'delivered',        -- Completed
            'cancelled'         -- Didn't answer / declined price
        )),
    agreed_price NUMERIC(12, 2) CHECK (agreed_price >= 0),
    payment_method VARCHAR(20)
        CHECK (payment_method IN ('cbe', 'telebirr')),
    payment_reference TEXT UNIQUE,
    admin_notes TEXT, -- Private notes from your phone call
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- visitors tracking 

CREATE TABLE site_events (
    id BIGSERIAL PRIMARY KEY,
    visitor_id UUID NOT NULL,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(30) NOT NULL
        CHECK (event_type IN ('page_view', 'product_view', 'add_to_cart', 'begin_checkout')),
    path TEXT,
    product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common foreign-key lookups
CREATE INDEX idx_products_category_id
    ON products(category_id);

CREATE INDEX idx_product_images_product_id
    ON product_images(product_id);

CREATE INDEX idx_cart_items_product_id
    ON cart_items(product_id);

CREATE INDEX idx_orders_user_id
    ON orders(user_id);

CREATE INDEX idx_order_items_product_id
    ON order_items(product_id);

CREATE INDEX idx_order_items_order_id
    ON order_items(order_id);


--for custome order

CREATE INDEX idx_custom_orders_status ON custom_orders(status);
CREATE INDEX idx_custom_orders_user_id ON custom_orders(user_id);

-- for cart analysis
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_users_created_at ON users(created_at);

-- for visitors tracking 
CREATE INDEX idx_site_events_created_at ON site_events(created_at);
CREATE INDEX idx_site_events_type_created ON site_events(event_type, created_at);
CREATE INDEX idx_site_events_product ON site_events(product_id) WHERE product_id IS NOT NULL;
