--Create database Pixel;
--Use Pixel;


--create table Products(
--	ProductID int primary key identity(1,1),
--	Article nvarchar(20) not null,
--	Name nvarchar(100) not null,
--	Category nvarchar(30) not null,
--	Description nvarchar(1000) not null,
--	Manufacturer nvarchar(100) not null,
--	Importer nvarchar(100) not null,
--	Price float not null check(Price > 0),
--	Unit nvarchar(15) not null,
--	Quantity int not null check(Quantity >= 0),
--	Discount float not null check(Discount >= 0 and Discount < 100),
--	Picture nvarchar(50)
--);

--create table Users(
--	UserID int primary key identity(1,1),
--	FIO nvarchar(100) not null,
--	Role nvarchar(20) not null,
--	Login nvarchar(20) not null,
--	Password nvarchar(20) not null
--);

--create table Orders(
--	OrderID int primary key identity(1,1),
--	Article nvarchar(20) not null,
--	Status nvarchar(20) not null,
--	Address nvarchar(150),
--	OrderDate date not null,
--	ReceiveDate date not null,
--);

--create table OrderItems(
--	OrderID int not null,
--	ProductID int not null,
--	Quantity int not null check(Quantity > 0),
--	constraint fk_orders foreign key (OrderID) references Orders(OrderID) on delete cascade,
--	constraint fk_items foreign key (ProductID) references Products(ProductID) on delete cascade
--);





insert into Users (FIO, Role, Login, Password)
select ФИО, Роль, Логин, Пароль from Users_import



insert into Products (Article, Name, Category, Description, Manufacturer, Importer, Price, Unit, Quantity, Discount, Picture)
select Артикул, Наименование, Категория, Описание, Производитель, Поставщик, 
cast(replace(Цена, ',', '.') as float) as Price,
Единица_измерения, 
cast(Количество_на_складе as int) as Quantity,
cast(Скидка as float),
Фото
from Products_import



insert into Orders (Article, Status, Address, OrderDate, ReceiveDate)
select Артикул_заказа, Статус_заказа, Адрес_пункта_выдачи, Дата_заказа, Дата_выдачи
from Orders_import



insert into OrderItems (OrderID, ProductID, Quantity)
select o.OrderID, p.ProductID, i.Количество
from Order_items_import as i
join Orders as o ON Артикул_заказа = o.Article
join Products as p ON Артикул_товара = p.Article
