import { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as cart from "../../services/cart.service";
import type { z } from "zod";
import type {
  addCartItemSchema,
  selectCartItemSchema,
  updateCartItemSchema,
} from "../../validations/cart.validations";
import type { idParamSchema } from "../../validations/catalog.validations";

export class CartController {
  get = async (req: Request, res: Response) => {
    return sendSuccess(res, await cart.getCartView(req.user!.id), "Cart fetched");
  };

  add = async (req: Request, res: Response) => {
    const input = req.body as z.infer<typeof addCartItemSchema>;
    return sendSuccess(res, await cart.addItem(req.user!.id, input), "Ditambahkan ke keranjang");
  };

  updateQuantity = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const { quantity } = req.body as z.infer<typeof updateCartItemSchema>;
    return sendSuccess(res, await cart.updateQuantity(req.user!.id, id, quantity), "Jumlah diperbarui");
  };

  select = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const { selected } = req.body as z.infer<typeof selectCartItemSchema>;
    return sendSuccess(res, await cart.setSelected(req.user!.id, id, selected), "Pilihan diperbarui");
  };

  remove = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    return sendSuccess(res, await cart.removeItem(req.user!.id, id), "Item dihapus");
  };

  clear = async (req: Request, res: Response) => {
    await cart.clearCart(req.user!.id);
    return sendSuccess(res, await cart.getCartView(req.user!.id), "Keranjang dikosongkan");
  };
}

export default new CartController();
