import type { User } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { productFields } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

async function ownProduct(user: User, id: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new ApiError(404, "We could not find that product");
    await managedShop(user, product.shopId);
    return product;
}

export const PATCH = route({ access: "user", body: productFields.partial() }, async ({ user, params, body }) => {
    const product = await ownProduct(user, params.id);
    await prisma.product.update({ where: { id: product.id }, data: body });
});

export const DELETE = route({ access: "user" }, async ({ user, params }) => {
    const product = await ownProduct(user, params.id);
    await prisma.product.delete({ where: { id: product.id } });
});
