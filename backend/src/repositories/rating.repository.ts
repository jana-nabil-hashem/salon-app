import { TestimonialModel } from "../models/content.model";
import type { StaffRating } from "../shared/catalog";

/**
 * The average star rating of each stylist, from published reviews only.
 * Older reviews have no stylist of their own, so their booking's is used.
 */
export async function staffRatings(): Promise<Map<string, StaffRating>> {
  const rows = await TestimonialModel.aggregate<{
    _id: unknown;
    average: number;
    count: number;
  }>([
    {
      $match: {
        isPublished: true,
        isDeleted: false,
        rating: { $gte: 1 },
      },
    },
    {
      $lookup: {
        from: "bookings",
        localField: "booking",
        foreignField: "_id",
        as: "fromBooking",
        pipeline: [{ $project: { staff: 1 } }],
      },
    },
    {
      $group: {
        _id: {
          $ifNull: ["$staff", { $first: "$fromBooking.staff" }],
        },
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
    { $match: { _id: { $ne: null } } },
  ]);

  return new Map(
    rows.map((row) => [
      String(row._id),
      { average: Math.round(row.average * 10) / 10, count: row.count },
    ]),
  );
}
