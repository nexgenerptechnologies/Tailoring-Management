# -*- coding: utf-8 -*-
# Copyright (c) 2026, NexGen ERP Technologies and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document

class TailoringBill(Document):
	def validate(self):
		self.calculate_totals()

	def calculate_totals(self):
		item_total = 0
		if self.items:
			for item in self.items:
				item.amount = (item.pcs or 0) * (item.rate or 0)
				item_total += item.amount

		self.grand_total = item_total + (self.extra or 0) + (self.fabric_amt or 0)
		self.due_amount = self.grand_total - (self.kasar or 0) - (self.paid_amount or 0)
