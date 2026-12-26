/// <reference path="../pb_data/types.d.ts" />

// Optional reason recorded by an admin when rejecting a booking request.
migrate(
  (app) => {
    const bookings = app.findCollectionByNameOrId("bookings");

    if (!bookings.fields.getByName("rejectionReason")) {
      bookings.fields.add(
        new TextField({ name: "rejectionReason", required: false, max: 500 })
      );
    }

    app.save(bookings);
  },
  (app) => {
    const bookings = app.findCollectionByNameOrId("bookings");
    const field = bookings.fields.getByName("rejectionReason");
    if (field) bookings.fields.removeById(field.id);
    app.save(bookings);
  }
);
