import Foundation

public enum MaxRemindersCommand: String, Codable, Sendable {
    case list = "reminders.list"
    case add = "reminders.add"
}

public enum MaxReminderStatusFilter: String, Codable, Sendable {
    case incomplete
    case completed
    case all
}

public struct MaxRemindersListParams: Codable, Sendable, Equatable {
    public var status: MaxReminderStatusFilter?
    public var limit: Int?

    public init(status: MaxReminderStatusFilter? = nil, limit: Int? = nil) {
        self.status = status
        self.limit = limit
    }
}

public struct MaxRemindersAddParams: Codable, Sendable, Equatable {
    public var title: String
    public var dueISO: String?
    public var notes: String?
    public var listId: String?
    public var listName: String?

    public init(
        title: String,
        dueISO: String? = nil,
        notes: String? = nil,
        listId: String? = nil,
        listName: String? = nil)
    {
        self.title = title
        self.dueISO = dueISO
        self.notes = notes
        self.listId = listId
        self.listName = listName
    }
}

public struct MaxReminderPayload: Codable, Sendable, Equatable {
    public var identifier: String
    public var title: String
    public var dueISO: String?
    public var completed: Bool
    public var listName: String?
    public var notes: String?

    public init(
        identifier: String,
        title: String,
        dueISO: String? = nil,
        completed: Bool,
        listName: String? = nil,
        notes: String? = nil)
    {
        self.identifier = identifier
        self.title = title
        self.dueISO = dueISO
        self.completed = completed
        self.listName = listName
        self.notes = notes
    }
}

public struct MaxRemindersListPayload: Codable, Sendable, Equatable {
    public var reminders: [MaxReminderPayload]

    public init(reminders: [MaxReminderPayload]) {
        self.reminders = reminders
    }
}

public struct MaxRemindersAddPayload: Codable, Sendable, Equatable {
    public var reminder: MaxReminderPayload

    public init(reminder: MaxReminderPayload) {
        self.reminder = reminder
    }
}
