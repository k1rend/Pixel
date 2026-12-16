const SequelizeAuto = require('sequelize-auto');

const auto = new SequelizeAuto(
    'Pixel',
    'server_pixel',
    'server_pixel',
    {
        host: 'localhost',
        port: '1433',
        dialect: 'mssql',

        directory: './models',
        
        additional: {
            timestamps: false
        },
        caseModel: 'p',
        caseProp: 'c',
        // noInitModels: false,
        schema: 'dbo',
    }
);

auto.run()
    .then(data => {
        console.log('Models generated successfully!');
        console.log('Tables:', data.tables);
        console.log('Relations:', data.Relations); 
    })
    .catch(err => {
        console.error('Error generating models:', err);
    });