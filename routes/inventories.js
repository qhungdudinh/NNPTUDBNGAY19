var express = require('express');
var router = express.Router();
let mongoose = require('mongoose')
let inventoryModel = require('../schemas/inventories')
let productModel = require('../schemas/products')

function validateBody(body) {
    let quantity = Number(body.quantity);

    if (!body.product) {
        return {
            message: 'product la bat buoc'
        }
    }
    if (!mongoose.Types.ObjectId.isValid(body.product)) {
        return {
            message: 'product khong hop le'
        }
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
        return {
            message: 'quantity phai la so lon hon 0'
        }
    }

    return {
        quantity
    }
}

async function findActiveProduct(productId) {
    return await productModel.findOne({
        _id: productId,
        isDeleted: false
    })
}

async function findInventory(productId) {
    return await inventoryModel.findOne({
        product: productId
    })
}

router.get('/', async function (req, res, next) {
    let data = await inventoryModel.find().populate({
        path: 'product',
        match: {
            isDeleted: false
        }
    })

    data = data.filter(function (item) {
        return item.product
    })

    res.send(data)
});

router.get('/:id', async function (req, res, next) {
    try {
        let result = await inventoryModel.findById(req.params.id).populate({
            path: 'product',
            match: {
                isDeleted: false
            }
        })

        if (!result || !result.product) {
            res.status(404).send({
                message: 'id not found'
            })
            return;
        }

        res.send(result)
    } catch (error) {
        res.status(404).send({
            message: error.message
        })
    }
});

router.post('/add_stock', async function (req, res, next) {
    try {
        let validated = validateBody(req.body);
        if (validated.message) {
            res.status(400).send(validated)
            return;
        }

        let product = await findActiveProduct(req.body.product);
        if (!product) {
            res.status(404).send({
                message: 'product not found'
            })
            return;
        }

        let result = await inventoryModel.findOneAndUpdate({
            product: req.body.product
        }, {
            $inc: {
                stock: validated.quantity
            }
        }, {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true
        }).populate({
            path: 'product',
            match: {
                isDeleted: false
            }
        })

        res.send(result)
    } catch (error) {
        res.status(400).send({
            message: error.message
        })
    }
})

router.post('/remove_stock', async function (req, res, next) {
    try {
        let validated = validateBody(req.body);
        if (validated.message) {
            res.status(400).send(validated)
            return;
        }

        let product = await findActiveProduct(req.body.product);
        if (!product) {
            res.status(404).send({
                message: 'product not found'
            })
            return;
        }

        let result = await inventoryModel.findOneAndUpdate({
            product: req.body.product,
            stock: {
                $gte: validated.quantity
            }
        }, {
            $inc: {
                stock: -validated.quantity
            }
        }, {
            new: true
        }).populate({
            path: 'product',
            match: {
                isDeleted: false
            }
        })

        if (!result) {
            let existedInventory = await findInventory(req.body.product);
            if (!existedInventory) {
                res.status(404).send({
                    message: 'inventory not found'
                })
                return;
            }

            res.status(400).send({
                message: 'stock khong du'
            })
            return;
        }

        res.send(result)
    } catch (error) {
        res.status(400).send({
            message: error.message
        })
    }
})

router.post('/reservation', async function (req, res, next) {
    try {
        let validated = validateBody(req.body);
        if (validated.message) {
            res.status(400).send(validated)
            return;
        }

        let product = await findActiveProduct(req.body.product);
        if (!product) {
            res.status(404).send({
                message: 'product not found'
            })
            return;
        }

        let result = await inventoryModel.findOneAndUpdate({
            product: req.body.product,
            stock: {
                $gte: validated.quantity
            }
        }, {
            $inc: {
                stock: -validated.quantity,
                reserved: validated.quantity
            }
        }, {
            new: true
        }).populate({
            path: 'product',
            match: {
                isDeleted: false
            }
        })

        if (!result) {
            let existedInventory = await findInventory(req.body.product);
            if (!existedInventory) {
                res.status(404).send({
                    message: 'inventory not found'
                })
                return;
            }

            res.status(400).send({
                message: 'stock khong du'
            })
            return;
        }

        res.send(result)
    } catch (error) {
        res.status(400).send({
            message: error.message
        })
    }
})

router.post('/sold', async function (req, res, next) {
    try {
        let validated = validateBody(req.body);
        if (validated.message) {
            res.status(400).send(validated)
            return;
        }

        let product = await findActiveProduct(req.body.product);
        if (!product) {
            res.status(404).send({
                message: 'product not found'
            })
            return;
        }

        let result = await inventoryModel.findOneAndUpdate({
            product: req.body.product,
            reserved: {
                $gte: validated.quantity
            }
        }, {
            $inc: {
                reserved: -validated.quantity,
                soldCount: validated.quantity
            }
        }, {
            new: true
        }).populate({
            path: 'product',
            match: {
                isDeleted: false
            }
        })

        if (!result) {
            let existedInventory = await findInventory(req.body.product);
            if (!existedInventory) {
                res.status(404).send({
                    message: 'inventory not found'
                })
                return;
            }

            res.status(400).send({
                message: 'reserved khong du'
            })
            return;
        }

        res.send(result)
    } catch (error) {
        res.status(400).send({
            message: error.message
        })
    }
})

module.exports = router;