"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import {
  ALLOWED_CAR_IMAGE_TYPES,
  MAX_CAR_IMAGE_BYTES,
  carFormSchema,
  getExtensionForImageMime,
  parseFeaturesList,
  slugifyCarName,
} from "@/lib/validation/car";

export interface CarActionState {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
}

const uuidSchema = z.string().uuid("Invalid identifier.");

function extractCarFormData(formData: FormData) {
  const rawName = String(formData.get("name") ?? "");
  const rawSlug = String(formData.get("slug") ?? "").trim();

  return carFormSchema.safeParse({
    name: rawName,
    slug: rawSlug ? slugifyCarName(rawSlug) : slugifyCarName(rawName),
    brand: formData.get("brand"),
    model: formData.get("model"),
    year: formData.get("year"),
    plateNumber: formData.get("plateNumber"),
    category: formData.get("category"),
    transmission: formData.get("transmission"),
    fuelType: formData.get("fuelType"),
    seats: formData.get("seats"),
    dailyRate: formData.get("dailyRate"),
    securityDeposit: formData.get("securityDeposit") ?? 0,
    includedKmPerDay: formData.get("includedKmPerDay") ?? "",
    extraKmCharge: formData.get("extraKmCharge") ?? "",
    withDriverRatePerKm: formData.get("withDriverRatePerKm") ?? "",
    status: formData.get("status"),
    description: formData.get("description") ?? "",
    featuresText: formData.get("featuresText") ?? "",
    isPublished: formData.get("isPublished") === "on",
    showOnHomepage: formData.get("showOnHomepage") === "on",
  });
}

function mapZodFieldErrors(issues: z.ZodIssue[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}

function revalidateCarPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/cars");
  revalidatePath("/admin");
  revalidatePath("/admin/cars");
  if (slug) {
    revalidatePath(`/cars/${slug}`);
  }
}

export async function createCar(
  _prevState: CarActionState,
  formData: FormData
): Promise<CarActionState> {
  await requireAdmin();

  const parsed = extractCarFormData(formData);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("cars")
    .insert({
      name: v.name,
      slug: v.slug,
      brand: v.brand,
      model: v.model,
      year: v.year,
      plate_number: v.plateNumber,
      category: v.category,
      transmission: v.transmission,
      fuel_type: v.fuelType,
      seats: v.seats,
      daily_rate: v.dailyRate,
      security_deposit: v.securityDeposit,
      included_km_per_day: v.includedKmPerDay,
      extra_km_charge: v.extraKmCharge,
      with_driver_rate_per_km: v.withDriverRatePerKm,
      status: v.status,
      description: v.description,
      features: parseFeaturesList(v.featuresText),
      is_published: v.isPublished,
      show_on_homepage: v.showOnHomepage,
    })
    .select("id, slug")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        error:
          "A vehicle with this slug or registration plate number already exists.",
      };
    }
    return { error: error?.message ?? "Could not create vehicle." };
  }

  revalidateCarPaths(data.slug);
  redirect(`/admin/cars/${data.id}?created=1`);
}

export async function updateCar(
  carId: string,
  _prevState: CarActionState,
  formData: FormData
): Promise<CarActionState> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(carId);
  if (!idCheck.success) {
    return { error: "Invalid vehicle ID." };
  }

  const parsed = extractCarFormData(formData);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("cars")
    .update({
      name: v.name,
      slug: v.slug,
      brand: v.brand,
      model: v.model,
      year: v.year,
      plate_number: v.plateNumber,
      category: v.category,
      transmission: v.transmission,
      fuel_type: v.fuelType,
      seats: v.seats,
      daily_rate: v.dailyRate,
      security_deposit: v.securityDeposit,
      included_km_per_day: v.includedKmPerDay,
      extra_km_charge: v.extraKmCharge,
      with_driver_rate_per_km: v.withDriverRatePerKm,
      status: v.status,
      description: v.description,
      features: parseFeaturesList(v.featuresText),
      is_published: v.isPublished,
      show_on_homepage: v.showOnHomepage,
    })
    .eq("id", idCheck.data)
    .select("slug")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        error:
          "Another vehicle already uses this slug or registration plate number.",
      };
    }
    return { error: error?.message ?? "Could not update vehicle." };
  }

  revalidateCarPaths(data.slug);
  revalidatePath(`/admin/cars/${idCheck.data}`);
  return { success: "Vehicle details saved." };
}

export async function toggleCarPublished(
  carId: string,
  nextPublished: boolean
): Promise<{ error?: string }> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(carId);
  if (!idCheck.success) return { error: "Invalid vehicle ID." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cars")
    .update({ is_published: nextPublished })
    .eq("id", idCheck.data)
    .select("slug")
    .single();

  if (error) return { error: error.message };

  revalidateCarPaths(data?.slug);
  revalidatePath(`/admin/cars/${idCheck.data}`);
  return {};
}

export async function toggleCarHomepage(
  carId: string,
  nextShowOnHomepage: boolean
): Promise<{ error?: string }> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(carId);
  if (!idCheck.success) return { error: "Invalid vehicle ID." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cars")
    .update({ show_on_homepage: nextShowOnHomepage })
    .eq("id", idCheck.data)
    .select("slug")
    .single();

  if (error) return { error: error.message };

  revalidateCarPaths(data?.slug);
  revalidatePath(`/admin/cars/${idCheck.data}`);
  return {};
}

export async function deleteCar(carId: string): Promise<{ error?: string }> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(carId);
  if (!idCheck.success) return { error: "Invalid vehicle ID." };

  const supabase = await createClient();

  // Fetch image paths before deleting the car row
  const { data: images } = await supabase
    .from("car_images")
    .select("storage_path")
    .eq("car_id", idCheck.data);

  const { data: deleted, error } = await supabase
    .from("cars")
    .delete()
    .eq("id", idCheck.data)
    .select("slug")
    .single();

  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "This vehicle has existing bookings and cannot be deleted. Set its status to Retired and unpublish it instead.",
      };
    }
    return { error: error.message };
  }

  const paths = (images ?? []).map((img) => img.storage_path);
  if (paths.length > 0) {
    await supabase.storage.from("car-images").remove(paths);
  }

  revalidateCarPaths(deleted?.slug);
  redirect("/admin/cars");
}

export async function uploadCarImage(
  carId: string,
  _prevState: CarActionState,
  formData: FormData
): Promise<CarActionState> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(carId);
  if (!idCheck.success) return { error: "Invalid vehicle ID." };

  // Support multi-file selection ("files") and single-file fallback ("file")
  const rawEntries = [
    ...formData.getAll("files"),
    ...formData.getAll("file"),
  ];
  const files = rawEntries.filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  );

  if (files.length === 0) {
    return { error: "Select one or more JPEG, PNG, or WebP images to upload." };
  }

  if (files.length > 10) {
    return { error: "Upload up to 10 photos at a time." };
  }

  // Validate ALL selected files before uploading any
  for (const file of files) {
    if (
      !ALLOWED_CAR_IMAGE_TYPES.includes(
        file.type as (typeof ALLOWED_CAR_IMAGE_TYPES)[number]
      )
    ) {
      return {
        error: `"${file.name}" is not supported. Use JPEG, PNG, or WebP images only.`,
      };
    }

    if (file.size > MAX_CAR_IMAGE_BYTES) {
      return {
        error: `"${file.name}" exceeds the 5 MB limit. Compress it before uploading.`,
      };
    }

    if (!getExtensionForImageMime(file.type)) {
      return { error: `Unsupported image format for "${file.name}".` };
    }
  }

  const altText = String(formData.get("altText") ?? "").trim().slice(0, 140);
  const supabase = await createClient();

  const { data: existingImages } = await supabase
    .from("car_images")
    .select("id, sort_order")
    .eq("car_id", idCheck.data);

  const existingCount = existingImages?.length ?? 0;
  let nextSortOrder =
    (existingImages ?? []).reduce(
      (max, item) => Math.max(max, item.sort_order),
      -1
    ) + 1;

  const uploadedPaths: string[] = [];
  const rowsToInsert: {
    car_id: string;
    storage_path: string;
    alt_text: string;
    is_primary: boolean;
    sort_order: number;
  }[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = getExtensionForImageMime(file.type);
    if (!ext) continue;

    const storagePath = `${idCheck.data}/${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("car-images")
      .upload(storagePath, buffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      // Roll back previously uploaded files from this batch
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("car-images").remove(uploadedPaths);
      }
      return { error: `Upload failed for "${file.name}": ${uploadError.message}` };
    }

    uploadedPaths.push(storagePath);
    rowsToInsert.push({
      car_id: idCheck.data,
      storage_path: storagePath,
      alt_text: altText,
      is_primary: existingCount === 0 && i === 0,
      sort_order: nextSortOrder++,
    });
  }

  const { error: dbError } = await supabase
    .from("car_images")
    .insert(rowsToInsert);

  if (dbError) {
    await supabase.storage.from("car-images").remove(uploadedPaths);
    return { error: `Could not save image records: ${dbError.message}` };
  }

  const { data: car } = await supabase
    .from("cars")
    .select("slug")
    .eq("id", idCheck.data)
    .maybeSingle();

  revalidateCarPaths(car?.slug);
  revalidatePath(`/admin/cars/${idCheck.data}`);
  return {
    success:
      rowsToInsert.length === 1
        ? "1 photo uploaded successfully."
        : `${rowsToInsert.length} photos uploaded successfully.`,
  };
}

export async function moveCarImage(
  carId: string,
  imageId: string,
  direction: "up" | "down"
): Promise<{ error?: string }> {
  await requireAdmin();

  if (
    !uuidSchema.safeParse(carId).success ||
    !uuidSchema.safeParse(imageId).success
  ) {
    return { error: "Invalid identifier." };
  }

  const supabase = await createClient();

  const { data: images, error: fetchError } = await supabase
    .from("car_images")
    .select("id, sort_order, is_primary")
    .eq("car_id", carId)
    .order("is_primary", { ascending: false })
    .order("sort_order", { ascending: true });

  if (fetchError || !images) {
    return { error: fetchError?.message ?? "Could not load images." };
  }

  const currentIndex = images.findIndex((img) => img.id === imageId);
  if (currentIndex === -1) return { error: "Image not found." };

  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (
    images[currentIndex].is_primary ||
    targetIndex < 0 ||
    targetIndex >= images.length ||
    (targetIndex === 0 && images[0].is_primary)
  ) {
    return {};
  }

  // Reorder array and write normalized sequential sort_order (0, 1, 2, ...)
  const reordered = [...images];
  const [moved] = reordered.splice(currentIndex, 1);
  reordered.splice(targetIndex, 0, moved);

  await Promise.all(
    reordered.map((img, idx) =>
      supabase
        .from("car_images")
        .update({ sort_order: idx })
        .eq("id", img.id)
        .eq("car_id", carId)
    )
  );

  const { data: car } = await supabase
    .from("cars")
    .select("slug")
    .eq("id", carId)
    .maybeSingle();

  revalidateCarPaths(car?.slug);
  revalidatePath(`/admin/cars/${carId}`);
  return {};
}

export async function setPrimaryCarImage(
  carId: string,
  imageId: string
): Promise<{ error?: string }> {
  await requireAdmin();

  if (
    !uuidSchema.safeParse(carId).success ||
    !uuidSchema.safeParse(imageId).success
  ) {
    return { error: "Invalid identifier." };
  }

  const supabase = await createClient();

  // Clear existing primary first to satisfy partial unique index
  const { error: clearError } = await supabase
    .from("car_images")
    .update({ is_primary: false })
    .eq("car_id", carId)
    .eq("is_primary", true);

  if (clearError) return { error: clearError.message };

  const { error: setError } = await supabase
    .from("car_images")
    .update({ is_primary: true })
    .eq("id", imageId)
    .eq("car_id", carId);

  if (setError) return { error: setError.message };

  const { data: car } = await supabase
    .from("cars")
    .select("slug")
    .eq("id", carId)
    .maybeSingle();

  revalidateCarPaths(car?.slug);
  revalidatePath(`/admin/cars/${carId}`);
  return {};
}

export async function deleteCarImage(
  carId: string,
  imageId: string
): Promise<{ error?: string }> {
  await requireAdmin();

  if (
    !uuidSchema.safeParse(carId).success ||
    !uuidSchema.safeParse(imageId).success
  ) {
    return { error: "Invalid identifier." };
  }

  const supabase = await createClient();

  const { data: img, error: deleteError } = await supabase
    .from("car_images")
    .delete()
    .eq("id", imageId)
    .eq("car_id", carId)
    .select("storage_path, is_primary")
    .single();

  if (deleteError || !img) {
    return { error: deleteError?.message ?? "Could not delete image." };
  }

  await supabase.storage.from("car-images").remove([img.storage_path]);

  // Promote the next remaining image to primary if we removed the primary photo
  if (img.is_primary) {
    const { data: nextImg } = await supabase
      .from("car_images")
      .select("id")
      .eq("car_id", carId)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextImg) {
      await supabase
        .from("car_images")
        .update({ is_primary: true })
        .eq("id", nextImg.id);
    }
  }

  const { data: car } = await supabase
    .from("cars")
    .select("slug")
    .eq("id", carId)
    .maybeSingle();

  revalidateCarPaths(car?.slug);
  revalidatePath(`/admin/cars/${carId}`);
  return {};
}
