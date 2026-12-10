import clientPromise from "@/lib/mongodb";

// Save traveller data in MongoDB
export async function POST(request) {
  try {
    const body = await request.json();

    const { name, destination, startDate, endDate } = body;

    if (!name || !startDate || !endDate) {
      return Response.json(
        { success: false, message: "All fields are required" },
        { status: 400 }
      );
    }

    if (startDate > endDate) {
      return Response.json(
        { success: false, message: "Invalid travel dates" },
        { status: 400 }
      );
    }

    const client = await clientPromise;

    const db = client.db("wayfinder");

    const result = await db.collection("travellers").insertOne({
      name,
      destination,
      startDate,
      endDate,
      createdAt: new Date(),
    });

    return Response.json({
      success: true,
      message: "Traveller added successfully!",
      id: result.insertedId,
    });
  } catch (error) {
    console.error("POST Error:", error);

    return Response.json(
      { success: false, message: "Failed to add traveller" },
      { status: 500 }
    );
  }
}

// Search matching travellers
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!destination || !startDate || !endDate) {
      return Response.json(
        { success: false, message: "Search details are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;

    const db = client.db("wayfinder");

    const travellers = await db.collection("travellers")
      .find({
        startDate: { $lte: endDate },
        endDate: { $gte: startDate },
      })
      .toArray();

    return Response.json({
      success: true,
      count: travellers.length,
      travellers,
    });
  } catch (error) {
    console.error("GET Error:", error);

    return Response.json(
      { success: false, message: "Failed to find travellers" },
      { status: 500 }
    );
  }
}